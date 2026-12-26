// Partículas subatómicas: cuánto pesan (balanza protón vs. electrones) y cuánto espacio ocupan (el átomo como un estadio).
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso, controlesPantalla, sepDock, enTope } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, letrero, vista, encuadrar, rnd } from '../comun.js';
import { suave } from './util.js';
import { respuestaOculta } from '../../docente.js';
import { sonido } from '../../sonido.js';

const MAXE = 4000;
const M_P = 1.6726e-27, M_N = 1.6749e-27, M_E = 9.109e-31;
const SUPx = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
function cientifica(x) { if (!x) return '0 kg'; const e = Math.floor(Math.log10(x)); const m = x / 10 ** e; return `${m.toFixed(3).replace('.', ',')} × 10${String(e).split('').map(c => SUPx[c] || c).join('')} kg`; }
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };

export function escenaParticulas(app, grupo) {
  const st = { modo: 'masa', n: 0, ang: 0, pesada: 'p', t: 0 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };

  /* ---------- balanza ---------- */
  const gB = new THREE.Group(); raiz.add(gB);
  const matMetal = mat({ color: '#9AA6B8', metalness: 0.55, roughness: 0.3 });
  const matMadera = mat({ color: '#7A5532', roughness: 0.8 });
  const base = new THREE.Mesh(GEO.cil, matMadera); base.scale.set(2.2, 0.35, 1.2); base.position.y = -3.4; gB.add(base);
  const poste = new THREE.Mesh(GEO.cil, matMetal); poste.scale.set(0.16, 6.4, 0.16); poste.position.y = -0.1; gB.add(poste);
  const PIV = new THREE.Vector3(0, 3.1, 0), L = 5;
  const brazo = new THREE.Group(); brazo.position.copy(PIV); gB.add(brazo);
  const viga = new THREE.Mesh(new THREE.BoxGeometry(2 * L + 0.4, 0.22, 0.3), matMetal); des.push(viga.geometry); brazo.add(viga);
  const fiel = new THREE.Mesh(GEO.cono, matMetal); fiel.scale.set(0.14, 0.9, 0.14); fiel.position.y = 0.6; brazo.add(fiel);
  const platos = [-1, 1].map(lado => {
    const g = new THREE.Group(); gB.add(g);
    const plato = new THREE.Mesh(GEO.cil, matMetal); plato.scale.set(1.7, 0.08, 1.7); g.add(plato);
    const hilos = [0, 1, 2].map(k => { const c = new THREE.Mesh(GEO.cil, matColor('#5B667A')); g.add(c); return { c, a: (k / 3) * Math.PI * 2 }; });
    g.userData = { lado, hilos };
    return g;
  });
  // el protón (o neutrón) en el plato izquierdo
  const matP = mat({ color: '#E5484D', roughness: 0.35 }), matN = mat({ color: '#9AA3B2', roughness: 0.35 });
  const pesa = new THREE.Mesh(GEO.esfera, matP); pesa.scale.setScalar(0.62); pesa.position.y = 0.66; platos[0].add(pesa);
  const etqPesa = letrero('1 protón', 0.5, { color: '#C8323C' }); platos[0].add(etqPesa); etqPesa.position.set(0, 2.0, 0);
  // los electrones en el plato derecho (montoncito)
  const geoE = new THREE.SphereGeometry(1, 8, 6); des.push(geoE);
  const instE = new THREE.InstancedMesh(geoE, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.35 }), MAXE + 10);
  instE.count = 0; platos[1].add(instE);
  const posE = [];
  { let capa = 0, enCapa = 0;
    for (let i = 0; i < MAXE + 10; i++) {
      const Rc = Math.max(0.3, 1.5 - capa * 0.045), cupo = Math.round(Math.PI * Rc * Rc / 0.016);
      const r = Rc * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
      posE.push(new THREE.Vector3(Math.cos(a) * r, 0.12 + capa * 0.085 + Math.random() * 0.04, Math.sin(a) * r));
      if (++enCapa >= cupo) { capa++; enCapa = 0; }
    } }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(0.06, 0.06, 0.06);
  posE.forEach((p, i) => { _m.compose(p, _q, _s); instE.setMatrixAt(i, _m); });
  const etqE = letrero('0 electrones', 0.5, { color: '#1E5BC6' }); platos[1].add(etqE); etqE.position.set(0, 3.0, 0);
  // masa debajo de cada plato
  const masaP = letrero('', 0.44, { color: '#C8323C' }); platos[0].add(masaP); masaP.position.set(0, -0.75, 0.6);
  const masaE = letrero('', 0.44, { color: '#1E5BC6' }); platos[1].add(masaE); masaE.position.set(0, -0.75, 0.6);
  const masaE2 = letrero('', 0.36, { color: '#5B667A', peso: 700 }); platos[1].add(masaE2); masaE2.position.set(0, -1.35, 0.6);
  const etqEstado = letrero('', 0.55); etqEstado.position.set(0, 5.4, 0); gB.add(etqEstado);

  /* ---------- estadio ---------- */
  const gE = new THREE.Group(); gE.visible = false; raiz.add(gE);
  const cancha = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 11), mat({ color: '#3E9B4F', roughness: 0.9 })); des.push(cancha.geometry); gE.add(cancha);
  const matLinea = mat({ color: '#FFFFFF', roughness: 0.6 });
  const lineas = [[[-9, 0, -5.5], [9, 0, -5.5]], [[-9, 0, 5.5], [9, 0, 5.5]], [[-9, 0, -5.5], [-9, 0, 5.5]], [[9, 0, -5.5], [9, 0, 5.5]], [[0, 0, -5.5], [0, 0, 5.5]]];
  lineas.forEach(([a, b]) => { const c = new THREE.Mesh(GEO.cil, matLinea); ponerCilindro(c, new THREE.Vector3(...a).setY(0.07), new THREE.Vector3(...b).setY(0.07), 0.05); gE.add(c); });
  const circ = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.05, 6, 64), matLinea); des.push(circ.geometry); circ.rotation.x = Math.PI / 2; circ.position.y = 0.07; gE.add(circ);
  const geoGrada = new THREE.CylinderGeometry(15.5, 12, 3.4, 72, 1, true); des.push(geoGrada);
  const grada = new THREE.Mesh(geoGrada, mat({ color: '#B8C1CF', roughness: 0.8, side: THREE.DoubleSide })); grada.scale.z = 0.74; grada.position.y = 1.65; gE.add(grada);
  const geoAnillo = new THREE.RingGeometry(10.6, 12, 72); des.push(geoAnillo);
  const piso = new THREE.Mesh(geoAnillo, mat({ color: '#8E99AA', side: THREE.DoubleSide })); piso.rotation.x = -Math.PI / 2; piso.scale.y = 0.74; piso.position.y = 0.02; gE.add(piso);
  // público: puntos de colores en las graderías
  const geoP = new THREE.SphereGeometry(1, 6, 4); des.push(geoP);
  const publico = new THREE.InstancedMesh(geoP, mat({ color: '#FFFFFF', roughness: 0.8 }), 900);
  const colP = ['#E5484D', '#2B6FE0', '#F2C94C', '#FFFFFF', '#2E8B57', '#17202E'];
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2, k = Math.random();
    const r = 12.2 + k * 3.1, y = 0.2 + k * 3.2;
    _m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * 0.74), _q, new THREE.Vector3(0.16, 0.16, 0.16));
    publico.setMatrixAt(i, _m); publico.setColorAt(i, new THREE.Color(colP[i % colP.length]));
  }
  gE.add(publico);
  // el núcleo: una bolita en el centro de la cancha
  const nucleo = new THREE.Mesh(GEO.esfera, matP); nucleo.scale.setScalar(0.09); nucleo.position.y = 0.2; gE.add(nucleo);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 48), mat({ color: '#E5484D', emissive: new THREE.Color('#E5484D'), emissiveIntensity: 0.6 })); des.push(aro.geometry);
  aro.rotation.x = Math.PI / 2; aro.position.y = 0.12; gE.add(aro);
  const etqNuc = letrero('Núcleo: una bolita de 1 cm', 1.0, { color: '#C8323C' }); etqNuc.position.set(0, 2.2, 0); gE.add(etqNuc);
  // nube de electrones del tamaño del estadio
  const geoNube = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2); des.push(geoNube);
  const nube = new THREE.Mesh(geoNube, mat({ color: '#6FA4F2', transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.4 })); nube.scale.set(16.5, 9, 12.2); gE.add(nube);
  const elecE = [0, 1, 2, 3, 4, 5].map(i => { const m = new THREE.Mesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 })); m.scale.setScalar(0.3); m.userData = { f: i * 1.05, inc: rnd(-0.5, 0.5), r: rnd(13, 16) }; gE.add(m); return m; });
  const etqNube = letrero('Los electrones se mueven por todo este espacio', 1.0, { color: '#1E5BC6' }); etqNube.position.set(0, 9.8, 0); gE.add(etqNube);

  /* ---------- panel ---------- */
  const cuerpo = h('div');
  const seg = segmentado([['masa', '¿Cuánto pesan?'], ['tamano', '¿Cuánto espacio ocupan?']], st.modo, (v) => poner(v));
  const tabla = h('div', { class: 'tabla-env' }, h('table', { class: 'tablita' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Partícula'), h('th', {}, 'Carga'), h('th', {}, 'Masa (kg)'), h('th', {}, 'Dónde está'))),
    h('tbody', {},
      h('tr', {}, h('td', { html: '<b style="color:var(--alerta)">Protón (p⁺)</b>' }), h('td', {}, '+1'), h('td', { html: '1,67 × 10<sup>−27</sup>' }), h('td', {}, 'Núcleo')),
      h('tr', {}, h('td', { html: '<b style="color:var(--suave)">Neutrón (n⁰)</b>' }), h('td', {}, '0'), h('td', { html: '1,67 × 10<sup>−27</sup>' }), h('td', {}, 'Núcleo')),
      h('tr', {}, h('td', { html: '<b style="color:var(--vivo)">Electrón (e⁻)</b>' }), h('td', {}, '−1'), h('td', { html: '9,11 × 10<sup>−31</sup>' }), h('td', {}, 'Alrededor del núcleo')))));
  app.panel.append(
    texto('El átomo está formado por tres partículas: <b>protones</b> y <b>neutrones</b> en el núcleo, y <b>electrones</b> a su alrededor.'),
    cuerpo,
    seccion('Las partículas del átomo', tabla,
      texto('Las descubrieron Thomson (electrón, 1897), Goldstein y Rutherford (protón, a partir de los rayos canales) y Chadwick (neutrón, 1932).', 'suave')),
  );

  // contador − / + : un toque suma 1 y, si se mantiene presionado, avanza cada vez más rápido
  const paradas = [];
  function sostener(b, d) {
    let reloj = 0, desde = 0;
    const parar = () => { clearTimeout(reloj); b.classList.remove('sostenido'); };
    const repetir = () => {
      const s = (performance.now() - desde) / 1000;
      if (!agregar(d * (s < 1.4 ? 1 : s < 2.4 ? 5 : s < 3.4 ? 25 : 100), true)) return parar();
      reloj = setTimeout(repetir, 80);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
      parar(); desde = performance.now(); b.classList.add('sostenido');
      if (agregar(d)) reloj = setTimeout(repetir, 400);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(ev, parar);
    b.addEventListener('click', (e) => { if (e.detail === 0) agregar(d); }); // teclado
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    paradas.push(parar);
    return b;
  }
  const valorE = h('output', { class: 'sost-v', 'aria-live': 'off' }, '0 e⁻');
  const bMenos = sostener(h('button', { class: 'cnt-b', 'aria-label': 'Quitar electrones', title: 'Mantenga presionado para quitar más rápido' }, '−'), -1);
  const bMas = sostener(h('button', { class: 'cnt-b', 'aria-label': 'Agregar electrones', title: 'Mantenga presionado para sumar más rápido' }, '+'), 1);
  const contador = h('div', { class: 'sost', role: 'group', 'aria-label': 'Electrones en el plato' }, bMenos, valorE, bMas);
  const dockMasa = [contador, boton('Vaciar', () => { st.n = 0; actualizarE(); })];
  const btnPesa = boton('Cambiar por un neutrón', () => cambiarPesa());
  const acercarse = () => { sonido.tocar('foton'); app.soltarEncuadre(); vista(app, new THREE.Vector3(0, 0.3, 0), 4, new THREE.Vector3(0, 0.5, 1)); };
  const dockTam = [boton('Acercarse al núcleo', acercarse), boton('Ver el estadio completo', () => vistaEstadio(), 'primario')];
  const grupoMasa = h('span', { style: { display: 'contents' } }, ...dockMasa, sepDock(), btnPesa);
  const grupoTam = h('span', { style: { display: 'contents' } }, ...dockTam);
  controlesPantalla(app, seg, sepDock(), grupoMasa, grupoTam);
  function ponerCuerpo() {
    cuerpo.innerHTML = '';
    grupoMasa.hidden = st.modo !== 'masa'; grupoTam.hidden = st.modo === 'masa';
    if (st.modo === 'masa') cuerpo.append(
      texto('¿Cuántos electrones hay que poner para igualar la masa de un solo protón? Mantenga presionado <b>+</b> en el contador de abajo: cada vez suma más rápido y se detiene en el equilibrio.'),
      texto('Un protón tiene unas <b>1836 veces</b> la masa de un electrón; el neutrón, un poco más. Por eso casi toda la masa del átomo está en su núcleo.', 'suave'));
    else cuerpo.append(
      texto('Si el núcleo fuera una <b>bolita de 1 cm</b> en el centro de la cancha, sus electrones se moverían por un espacio del tamaño de un <b>estadio</b>.'),
      texto('El núcleo es entre 10 000 y 100 000 veces más pequeño que el átomo, pero tiene más del 99,9 % de su masa. Casi todo el átomo es <b>espacio vacío</b>. (La bolita está dibujada más grande de lo real para que se vea.)', 'suave'));
  }
  const masaPesa = () => (st.pesada === 'p' ? M_P : M_N);
  const necesarios = () => Math.round(masaPesa() / M_E);
  // devuelve false cuando conviene dejar de repetir (tope o equilibrio)
  function agregar(k, sostenido) {
    const antes = st.n, nec = necesarios();
    st.n = THREE.MathUtils.clamp(st.n + k, 0, MAXE);
    if (sostenido && (antes - nec) * (st.n - nec) < 0) st.n = nec; // manteniendo presionado, no se pasa del equilibrio
    if (st.n === antes) { aviso(k > 0 ? 'La balanza no admite más electrones.' : 'No quedan electrones que quitar.', 'info'); return false; }
    actualizarE();
    if (st.n === nec) { aviso(`¡Equilibrio! Hicieron falta ${nec} electrones para igualar la masa de un ${st.pesada === 'p' ? 'protón' : 'neutrón'}.`, 'ok', 5000, { explica: true }); return false; }
    if ((antes - nec) * (st.n - nec) < 0) aviso(st.n > nec ? 'Ahora los electrones pesan más: la balanza se inclina hacia ellos.' : 'Ahora el protón pesa más.', 'info', 3000, { explica: true });
    return true;
  }
  function cambiarPesa() {
    st.pesada = st.pesada === 'p' ? 'n' : 'p';
    sonido.tocar('metal:suave');
    pesa.material = st.pesada === 'p' ? matP : matN;
    btnPesa.textContent = st.pesada === 'p' ? 'Cambiar por un neutrón' : 'Volver al protón';
    cambiarTexto(etqPesa, st.pesada === 'p' ? '1 protón' : '1 neutrón', { ...OPT, color: st.pesada === 'p' ? '#C8323C' : '#3A4558' });
    actualizarE(); ponerCuerpo();
  }
  let nAntes = null;
  function actualizarE() {
    if (nAntes !== null && nAntes !== st.n) sonido.tocar('choque', { x: 0.9, nivel: 0.8 });
    nAntes = st.n;
    instE.count = st.n;
    enTope(bMenos, st.n <= 0); enTope(bMas, st.n >= MAXE);
    valorE.textContent = `${st.n.toLocaleString('es-CL')} e⁻`;
    cambiarTexto(etqE, `${st.n.toLocaleString('es-CL')} ${st.n === 1 ? 'electrón' : 'electrones'}`, { ...OPT, color: '#1E5BC6' });
    cambiarTexto(masaP, `Masa: ${cientifica(masaPesa())}`, { ...OPT, color: st.pesada === 'p' ? '#C8323C' : '#3A4558' });
    cambiarTexto(masaE, `Masa: ${cientifica(st.n * M_E)}`, { ...OPT, color: '#1E5BC6' });
    cambiarTexto(masaE2, st.n ? `${st.n.toLocaleString('es-CL')} × ${cientifica(M_E)}` : `1 electrón = ${cientifica(M_E)}`, { ...OPT, color: '#5B667A', peso: 700 });
    const dif = necesarios() - st.n;
    cambiarTexto(etqEstado, !st.n && respuestaOculta(app) ? '¿Cuántos electrones igualan la masa?' : dif > 0 ? `Faltan ${dif.toLocaleString('es-CL')} electrones para igualar la masa` : dif < 0 ? `Sobran ${(-dif).toLocaleString('es-CL')} electrones: pesan más que el ${st.pesada === 'p' ? 'protón' : 'neutrón'}` : 'Equilibrio: la misma masa a cada lado', { ...OPT, color: dif === 0 ? '#1F7A3A' : '#17202E' });
  }
  function vistaEstadio() { app.soltarEncuadre(); vista(app, new THREE.Vector3(0, 2, 0), 42, new THREE.Vector3(0, 0.75, 1)); }
  function poner(m) {
    st.modo = m; seg.poner(m);
    gB.visible = m === 'masa'; gE.visible = m === 'tamano';
    ponerCuerpo();
    if (m === 'masa') encuadrar(app, [-6.5, -3.6, -1.7], [6.5, 5.7, 1.7], [0, 0.12, 1]); else vistaEstadio(); // la balanza entera
  }

  actualizarE(); poner('masa');
  app.ganchos.momento = (k) => {
    if (st.pesada !== 'p') cambiarPesa();
    st.n = k === 1 ? 0 : necesarios(); actualizarE();
    poner(k < 3 ? 'masa' : 'tamano');
    if (k === 4) acercarse();
  };

  return {
    actualizar(dt, t) {
      st.t += dt;
      if (gB.visible) {
        const meta = 0.3 * THREE.MathUtils.clamp((necesarios() - st.n) / necesarios(), -1, 1);
        st.ang += (meta - st.ang) * Math.min(1, dt * 3);
        brazo.rotation.z = st.ang; // positivo: baja el lado izquierdo
        platos.forEach(p => {
          const lado = p.userData.lado;
          const extremo = new THREE.Vector3(lado * L * Math.cos(st.ang), lado * L * Math.sin(st.ang), 0).add(PIV);
          p.position.set(extremo.x, extremo.y - 3.4, 0);
          p.userData.hilos.forEach(({ c, a }) => ponerCilindro(c, new THREE.Vector3(Math.cos(a) * 1.55, 0.05, Math.sin(a) * 1.55), new THREE.Vector3(0, 3.4, 0), 0.025));
        });
      }
      if (gE.visible) {
        aro.scale.setScalar(1 + 0.25 * Math.sin(t * 4));
        elecE.forEach(e => { const u = e.userData; u.f += dt * 0.5; e.position.set(Math.cos(u.f) * u.r, 4 + Math.sin(u.f * 1.3 + u.inc) * 3, Math.sin(u.f) * u.r * 0.74); });
      }
    },
    salir() { paradas.forEach(f => f()); des.forEach(x => x.dispose()); instE.dispose(); publico.dispose(); },
    caja() { return new THREE.Box3().setFromObject(gB.visible ? gB : gE); },
  };
}
