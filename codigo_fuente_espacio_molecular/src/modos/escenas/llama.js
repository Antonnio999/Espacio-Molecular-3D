// Ensayo a la llama: cada elemento da a la llama colores propios (modelo de Bohr: los electrones emiten luz al volver a su nivel).
// La muestra se lleva a la llama tocando un vidrio de reloj del mesón, o arrastrando el asa con el mouse.
import * as THREE from 'three';
import { h, seccion, boton, controlesPantalla, instruccion } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, rnd, crearClickeables } from '../comun.js';
import { colorLuz, texturaSuave, suave } from './util.js';
import { microtex } from '../../microtex.js';
import { geoLlama, matLlama, mechero, BOCA_MECHERO, mesa, CRISTAL, juntar, cajita, torno } from '../../piezas.js';
import { unir } from '../../paisaje.js';
import { sonido } from '../../sonido.js';
import { fondo } from '../../sonido_app.js';

// color que se ve en la llama y líneas principales del espectro de emisión (nm, intensidad relativa)
export const SALES = {
  Li: { sal: 'Cloruro de litio', el: 'litio', color: '#E8203A', nombre: 'rojo carmín', lineas: [[670.8, 1], [610.4, 0.35], [460.3, 0.12]] },
  Na: { sal: 'Cloruro de sodio (sal de mesa)', el: 'sodio', color: '#FFA412', nombre: 'amarillo anaranjado', lineas: [[589.0, 1], [589.6, 0.9]] },
  K: { sal: 'Cloruro de potasio', el: 'potasio', color: '#B07CFF', nombre: 'lila', lineas: [[766.5, 1], [769.9, 0.8], [404.4, 0.45]] },
  Ca: { sal: 'Cloruro de calcio', el: 'calcio', color: '#FF5A1F', nombre: 'rojo anaranjado', lineas: [[622, 1], [554, 0.55], [422.7, 0.4]] },
  Sr: { sal: 'Cloruro de estroncio', el: 'estroncio', color: '#FF1C1C', nombre: 'rojo intenso', lineas: [[650.4, 1], [662, 0.85], [682, 0.6], [460.7, 0.45]] },
  Ba: { sal: 'Cloruro de bario', el: 'bario', color: '#8BD12E', nombre: 'verde manzana', lineas: [[553.5, 1], [524.2, 0.6], [513.9, 0.5]] },
  Cu: { sal: 'Cloruro de cobre(II)', el: 'cobre', color: '#14C79B', nombre: 'verde azulado', lineas: [[521.8, 1], [510.5, 0.8], [515.3, 0.6], [435, 0.5], [578.2, 0.35]] },
};
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false, orden: 20 };
const MESA = -3;
const SIN_CALENTAR = 'Sin calentar:\nestado fundamental';
// las sales, con su color de verdad: estos cloruros son blancos y solo el de cobre(II) es verde azulado. El color de la llama
// no se adelanta en el pocillo: sale únicamente de SALES, cuando la sal está en la llama
const colorSal = (s) => new THREE.Color(s === 'Cu' ? '#3FA79A' : '#F7F7F3');
// montoncito de cristales, siempre igual: cubos (NaCl y KCl) o granos irregulares
const geoMonton = (tipo, n, radio, alto, r) => juntar(Array.from({ length: n }, (_, i) => { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996; return [CRISTAL[tipo](), [Math.cos(a) * q * radio, r * 0.6 + alto * (1 - q * q), Math.sin(a) * q * radio], [i * 0.7, i * 1.3, i * 0.4], r * (0.85 + 0.3 * ((i * 0.618) % 1))]; }));

export function escenaLlama(app, grupo) {
  const st = { el: null, carga: null, t: 0, enLlama: 0, fase: 0, fuegos: [], ondas: [], arrastre: null, auto: null };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const add = (o) => { raiz.add(o); return o; };

  // mesón de laboratorio
  const BX = -3, kit = { raiz, guardar: (x) => { des.push(x); return x; } };
  // de tono medio: sobre él se distinguen las sales blancas en los seis temas
  mesa(kit, { ancho: 22, fondo: 5.5, alto: 0.4, y: MESA, liso: '#8391A8', apoyos: [[BX, 0, 1.1], [-8.2, 0, 0.7], ...Object.keys(SALES).map((_, i) => [0.4 + i * 1.36, 1.4, 0.55])] });

  // mechero
  mechero(kit, { x: BX, y: MESA });
  const Y_LLAMA = MESA + BOCA_MECHERO - 0.02;
  const geoL = geoLlama(); des.push(geoL);
  const mExt = matLlama('#4F7BFF', 0.55), mCol = matLlama('#FFFFFF', 0), mInt = matLlama('#1F49E0', 0.85); des.push(mExt, mCol, mInt);
  mInt.uniforms.uMezcla.value = 0.7;
  const llamaExt = add(new THREE.Mesh(geoL, mExt)); llamaExt.scale.set(0.95, 2.6, 0.95);
  const llamaCol = add(new THREE.Mesh(geoL, mCol)); llamaCol.scale.set(1.35, 4.1, 1.35);
  const llamaInt = add(new THREE.Mesh(geoL, mInt)); llamaInt.scale.set(0.5, 1.05, 0.5);
  [llamaExt, llamaCol, llamaInt].forEach((m, i) => { m.position.set(BX, Y_LLAMA, 0); m.renderOrder = 6 + i; });
  const luzLlama = new THREE.PointLight('#7FA2FF', 6, 7); luzLlama.position.set(BX, Y_LLAMA + 1.3, 0.6); add(luzLlama);
  const etMechero = add(letrero('Mechero', 0.55)); etMechero.position.set(BX, MESA - 0.9, 1.8);

  // vidrios de reloj con las sales
  const VX0 = 0.4, VDX = 1.36, VZ = 1.4;
  const geoVidrio = kit.guardar(torno([[0, -0.32], [0.16, -0.31], [0.32, -0.25], [0.42, -0.15], [0.445, -0.14], [0.42, -0.125], [0.3, -0.22], [0.15, -0.28], [0, -0.29]], 28));
  const matVid = mat({ color: '#DDEAF5', transparent: true, opacity: 0.5, roughness: 0.05, depthWrite: false });
  const geoSal = { cubo: kit.guardar(geoMonton('cubo', 34, 0.26, 0.17, 0.052)), grano: kit.guardar(geoMonton('grano', 40, 0.27, 0.17, 0.058)) };
  const matBlanca = mat({ color: colorSal('Na'), roughness: 0.45, flatShading: true });
  const vidrios = Object.entries(SALES).map(([s, d], i) => {
    const g = new THREE.Group(); g.position.set(VX0 + i * VDX, MESA + 0.42, VZ); add(g);
    const v = new THREE.Mesh(geoVidrio, matVid); g.add(v);
    // la sal: un montoncito de cristales opacos, legible sobre el mesón; el vidrio sigue transparente
    const polvo = new THREE.Mesh(geoSal[s === 'Na' || s === 'K' ? 'cubo' : 'grano'], s === 'Cu' ? mat({ color: colorSal(s), roughness: 0.45, flatShading: true }) : matBlanca); polvo.position.y = -0.27;
    g.add(polvo);
    g.scale.setScalar(1.3);
    // el nombre va delante del pocillo, abajo, sobre el mesón (nunca al centro de la escena)
    const et = letrero(s, 0.46); et.userData.prio = 2; et.userData.minPx = 15; et.position.set(g.position.x, MESA - 0.22, 2.85); add(et); // en el canto del mesón: no tapa la sal
    return { s, g, v, polvo, et };
  });

  // asa de alambre (se arrastra): la punta es el origen del grupo
  const asa = new THREE.Group(); add(asa);
  const alambre = new THREE.Mesh(GEO.cil, matColor('#B8BDC9', { metalness: 0.6, roughness: 0.3 }));
  const mango = new THREE.Mesh(GEO.cil, matColor('#4A3426'));
  const pA = new THREE.Vector3(2.9, 1.0, 0);
  ponerCilindro(alambre, new THREE.Vector3(0, 0, 0), pA, 0.035);
  ponerCilindro(mango, pA, pA.clone().add(new THREE.Vector3(1.7, 0.55, 0)), 0.12);
  const lazo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 20), matColor('#B8BDC9', { metalness: 0.6, roughness: 0.3 })); des.push(lazo.geometry);
  const matMuestra = mat({ color: '#F4F4F4', roughness: 0.9, map: microtex.grano(), emissive: new THREE.Color('#000000') });
  // la muestra pegada al lazo del asa: unos pocos granos opacos
  const muestra = new THREE.Group(); muestra.visible = false;
  muestra.add(new THREE.Mesh(kit.guardar(juntar([[0, 0, 0, 0.085], [0.07, 0.03, 0.03, 0.06], [-0.06, 0.02, -0.04, 0.06], [0.01, 0.07, -0.02, 0.055], [-0.02, -0.05, 0.05, 0.055]].map(([x, y, z, r], i) => [CRISTAL.grano(), [x, y, z], [i, i * 2, i * 3], r * 1.1]))), matMuestra));
  // zona invisible más gruesa para tomar el asa con el mouse
  const matInv = new THREE.MeshBasicMaterial({ visible: false }); des.push(matInv);
  const agarre = new THREE.Mesh(GEO.cil, matInv); ponerCilindro(agarre, new THREE.Vector3(0, 0, 0), pA.clone().add(new THREE.Vector3(1.7, 0.55, 0)), 0.35);
  asa.add(alambre, mango, lazo, muestra, agarre);
  // nombre de la sal que está en la llama: junto al asa, a un costado de la llama (viaja con el asa)
  const etSal = letrero('Sal', 0.5, { color: '#17202E', borde: '#9DB8E8' }); etSal.userData.prio = 3; etSal.userData.minPx = 15;
  etSal.position.set(pA.x + 1.1, pA.y + 1.35, 0.25); etSal.visible = false; asa.add(etSal);
  const REPOSO = new THREE.Vector3(-1.5, MESA + 1.25, VZ - 0.6);
  asa.position.copy(REPOSO);
  // anillo bajo la sal que está puesta en el asa
  const marca = add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 40), mat({ color: '#1E6BFF', emissive: new THREE.Color('#1E6BFF'), emissiveIntensity: 0.5 }))); des.push(marca.geometry);
  marca.rotation.x = Math.PI / 2; marca.visible = false;

  // modelo de Bohr (esquema)
  const bohr = new THREE.Group(); bohr.position.set(8.6, 2.4, 0); bohr.scale.setScalar(0.85); add(bohr);
  const nuc = new THREE.Mesh(GEO.esfera, matColor('#E5484D')); nuc.scale.setScalar(0.32); bohr.add(nuc);
  const radios = [0.9, 1.55, 2.2, 2.85];
  radios.forEach((r, i) => {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 72), new THREE.MeshBasicMaterial({ color: '#AEB9CE' }));
    o.userData.propio = true; bohr.add(o);
    // cada número en su órbita, uno arriba y el siguiente abajo: así no se pisan ni en un celular
    const s = spriteTexto(`n = ${i + 1}`, 0.6, { color: '#3F4A5E', tam: 46, peso: 800, contorno: '#FFFFFF' }); s.position.set(0, i % 2 ? -r : r, 0.05); bohr.add(s);
  });
  const elec = new THREE.Mesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 })); elec.scale.setScalar(0.16); bohr.add(elec);
  const tBohr = add(letrero('Lo que pasa\nen cada átomo', 1.06)); tBohr.position.set(8.6, 5.55, 0); // en dos líneas: no alcanza al espectroscopio
  const tEstado = add(letrero(SIN_CALENTAR, 0.92)); tEstado.position.set(8.6, -1, 0);
  const decirEstado = (t, opt = OPT) => { tEstado.userData.alto = t.includes('\n') ? 0.92 : 0.52; cambiarTexto(tEstado, t, opt); }; // misma letra en una o dos líneas

  // espectroscopio: una caja con su pantalla, que se ve desde cualquier ángulo
  const espec = new THREE.Group(); espec.position.set(1.7, 5.9, -0.4); add(espec);
  const caja = new THREE.Mesh(cajita(8.6, 1.9, 0.6, 0.12), mat({ color: '#F4F6F9', roughness: 0.5 })); des.push(caja.geometry); espec.add(caja);
  const pant = new THREE.Mesh(cajita(8.0, 1.2, 0.62, 0.05), mat({ color: '#1B2130', roughness: 0.6 })); des.push(pant.geometry); pant.position.y = -0.15; espec.add(pant);
  const ESC_X = (nm) => -3.8 + ((nm - 380) / 400) * 7.6;
  // arcoíris tenue de referencia, en una sola malla
  espec.add(new THREE.Mesh(kit.guardar(unir(Array.from({ length: 50 }, (_, i) => ({ geo: new THREE.BoxGeometry(7.6 / 50 + 0.005, 0.12, 0.02), tono: colorLuz(384 + i * 8), en: [ESC_X(384 + i * 8), -0.62, 0.32] })))), kit.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45 }))));
  // la escala: solo los números, con la unidad una vez al final (en un celular se agrandan y con «nm» en cada uno se pisaban).
  // Van sobre la caja clara, igual en todas las paletas: por eso su tono es fijo
  [[400, '400'], [500, '500'], [600, '600'], [700, '700'], [770, 'nm']].forEach(([nm, t]) => { const s = spriteTexto(t, 0.3, { color: '#3F4A5E', contorno: '#F4F6F9', tam: 40, padding: 8, fijo: true }); s.userData.letrero = true; s.position.set(ESC_X(nm), 0.62, 0.34); espec.add(s); });
  const lineas = new THREE.Group(); lineas.position.z = 0.33; espec.add(lineas);
  const tEsp = add(letrero('Espectroscopio: colores que emite el elemento', 0.58)); tEsp.position.set(1.7, 7.35, -0.4);

  // fuegos artificiales: partículas de color sobre el fondo (sin cielo pintado)
  const mortero = add(new THREE.Mesh(torno([[0, -0.6], [0.62, -0.6], [0.64, -0.54], [0.62, -0.46], [0.46, -0.42], [0.4, 0.44], [0.46, 0.5], [0.46, 0.6], [0.34, 0.6], [0.34, 0.1], [0, 0.1]], 28), mat({ color: '#5B667A', roughness: 0.5, metalness: 0.3 }))); mortero.position.set(-8.2, MESA + 0.6, 0); des.push(mortero.geometry);
  const etFuegos = add(letrero('Fuegos artificiales', 0.55)); etFuegos.position.set(-8.2, MESA - 0.9, 1.6);
  const MAXC = 1600;
  const pos = new Float32Array(MAXC * 3), colA = new Float32Array(MAXC * 4);
  const chispasGeo = new THREE.BufferGeometry();
  chispasGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); chispasGeo.setAttribute('color', new THREE.BufferAttribute(colA, 4));
  const chispasMat = new THREE.PointsMaterial({ size: 0.34, map: texturaSuave(), vertexColors: true, transparent: true, depthWrite: false });
  const chispas = add(new THREE.Points(chispasGeo, chispasMat)); chispas.frustumCulled = false; des.push(chispasGeo, chispasMat);
  const parts = [];

  /* panel y controles */
  const info = h('div', { class: 'resultado' }, h('p', { class: 'ptxt' }, 'Sin muestra, la llama del mechero es azul: es el gas que se quema.'));
  app.panel.append(
    texto('Al calentar una sal, los electrones de sus átomos saltan a niveles más altos. Al volver, <b>emiten luz</b> de colores propios de cada elemento (modelo de Bohr).'),
    info,
    seccion('¿Dónde se ve esto?', lista([
      'En los <b>fuegos artificiales</b>: estroncio para el rojo, bario para el verde, sodio para el amarillo y cobre para el verde azulado.',
      'En las luminarias de <b>sodio</b> de las calles.',
      'En la luz de las estrellas: así se descubrió el <b>helio</b> en el Sol, en 1868.',
    ])),
    texto('En la sala este ensayo lo hace el profesor: hay una llama y algunas sales son tóxicas.', 'suave'),
  );
  controlesPantalla(app, boton('Sacar de la llama', () => { st.auto = { pasos: [REPOSO.clone()], i: 0 }; }), boton('Lanzar fuego artificial', () => lanzar(), 'primario'));
  // las sales se eligen directamente en el mesón
  const clk = crearClickeables(app);
  const geoZona = new THREE.CylinderGeometry(0.5, 0.5, 1.1, 12); des.push(geoZona);
  vidrios.forEach(v => {
    const zona = new THREE.Mesh(geoZona, matInv); zona.position.y = -0.4; v.g.add(zona);
    clk.agregar(v.g, { nombre: SALES[v.s].sal, alClic: () => llevar(v.s), punto: [0, 0.25, 0], tam: 0.38 });
  });
  const ins = instruccion(app, '<b>Toque una sal</b> del mesón, o arrastre el asa hasta una sal y luego a la llama.');

  const PUNTO_LLAMA = new THREE.Vector3(BX + 0.05, Y_LLAMA + 1.2, 0);
  function llevar(s) {
    const v = vidrios.find(x => x.s === s);
    const sobre = v.g.position.clone().add(new THREE.Vector3(0, 0.75, 0));
    st.auto = { s, pasos: [sobre, v.g.position.clone().add(new THREE.Vector3(0, -0.2, 0)), sobre, PUNTO_LLAMA.clone().add(new THREE.Vector3(0, 0.4, 0.6)), PUNTO_LLAMA.clone()], i: 0 };
  }
  function cargarSal(s) {
    if (st.carga === s) return;
    st.carga = s; sonido.tocar('vidrio'); muestra.visible = true; matMuestra.color.copy(colorSal(s));
    cambiarTexto(etSal, SALES[s].sal, { ...OPT, borde: '#9DB8E8' }); etSal.visible = true;
    const v = vidrios.find(x => x.s === s);
    marca.position.set(v.g.position.x, MESA + 0.06, v.g.position.z); marca.visible = true;
  }
  function ponerElemento(s) {
    if (st.el === s) return;
    st.el = s; st.fase = 0; if (s) sonido.tocar('foton:absorbe');
    while (lineas.children.length) { const c = lineas.children.pop(); c.geometry.dispose(); c.material.dispose(); }
    if (!s) {
      info.innerHTML = '<p class="ptxt">Sin muestra, la llama del mechero es azul: es el gas que se quema.</p>';
      decirEstado(SIN_CALENTAR);
      return;
    }
    const d = SALES[s];
    info.innerHTML = `<b>${d.sal}</b><p>La llama se vuelve <b>${d.nombre}</b>. Ese color lo emiten los átomos de <b>${d.el}</b>. En el espectroscopio aparecen solo algunas líneas de color: son la “huella digital” del ${d.el}.</p>`;
    d.lineas.forEach(([nm, I]) => {
      const c = colorLuz(nm);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.1 * (0.45 + 0.55 * I), 0.05), new THREE.MeshBasicMaterial({ color: c }));
      m.position.set(ESC_X(nm), -0.15, 0); lineas.add(m);
      const brillo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1 * (0.45 + 0.55 * I), 0.02), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3 }));
      brillo.position.copy(m.position); lineas.add(brillo);
    });
  }

  function lanzar() {
    const s = st.el || Object.keys(SALES)[Math.floor(Math.random() * 7)];
    const centro = new THREE.Vector3(-8.2 + rnd(-2, 2), rnd(5.5, 8), rnd(-0.5, 0.5));
    st.fuegos.push({ t: 0, desde: mortero.position.clone().add(new THREE.Vector3(0, 0.6, 0)), hasta: centro, c: new THREE.Color(SALES[s].color), s });
  }
  function estallar(f) {
    sonido.tocar('chispa', { nivel: 0.55 });
    for (let i = 0; i < 170 && parts.length < MAXC; i++) {
      const d = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (d.lengthSq() > 1) { i--; continue; }
      parts.push({ p: f.hasta.clone(), v: d.multiplyScalar(rnd(1.8, 3.0)), vida: 1, c: f.c });
    }
    const t = spriteTexto(`${f.s}: ${SALES[f.s].nombre}`, 0.55, { color: '#17202E', fondo: 'rgba(255,255,255,0.9)', borde: '#D5DBE5', tam: 40, peso: 900, padding: 12, depthTest: false, orden: 20 });
    t.position.copy(f.hasta).add(new THREE.Vector3(0, -2.3, 0.2)); t.userData.vida = 2.4; add(t); st.ondas.push({ etiqueta: t });
  }

  function enLlama(s) { st.auto = null; asa.position.copy(PUNTO_LLAMA); cargarSal(s); st.enLlama = 1; ponerElemento(s); }
  Object.assign(app.ganchos, {
    enLlama,
    corriendo: () => !!st.auto,
    completar: () => { if (st.auto) { if (st.auto.s) enLlama(st.auto.s); else { asa.position.copy(REPOSO); st.auto = null; } } },
  });

  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // los espectros y sus pantallas se miran de frente
  // el mesón entero a la izquierda y, a la derecha, el letrero más largo del átomo
  const CAJA = new THREE.Box3(new THREE.Vector3(-11, MESA - 1.4, -0.5), new THREE.Vector3(11.5, 7.8, 0.5));
  app.encuadrarLibre(CAJA.clone(), new THREE.Vector3(0, 0.12, 1), 1.02);
  const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.2);
  const _p = new THREE.Vector3();
  const tocaAsa = (ray) => ray.intersectObjects([alambre, mango, lazo, agarre, ...muestra.children], false).length > 0;

  return {
    alPasar(ray) { const sobre = clk.alPasar(ray); return sobre || tocaAsa(ray); },
    alPresionar(ray) {
      if (!tocaAsa(ray) || !ray.ray.intersectPlane(PLANO, _p)) return false;
      st.auto = null; st.arrastre = { off: asa.position.clone().sub(_p), meta: asa.position.clone() };
      return true;
    },
    alArrastrar(ray) { if (st.arrastre && ray.ray.intersectPlane(PLANO, _p)) st.arrastre.meta.copy(_p).add(st.arrastre.off); },
    alSoltar() { st.arrastre = null; },
    alTocar(ray) { return clk.alTocar(ray); },
    actualizar(dt, t) {
      st.t += dt;
      clk.actualizar(dt, t);
      fondo('llama', 0.28 + 0.12 * st.enLlama);
      // movimiento del asa: la mano, el recorrido automático o quieta
      if (st.arrastre) { asa.position.lerp(st.arrastre.meta, Math.min(1, dt * 16)); asa.position.y = Math.max(asa.position.y, MESA + 0.3); }
      else if (st.auto) {
        const meta = st.auto.pasos[st.auto.i];
        asa.position.lerp(meta, Math.min(1, dt * 5));
        if (asa.position.distanceTo(meta) < 0.08) { st.auto.i++; if (st.auto.i >= st.auto.pasos.length) st.auto = null; }
      }
      // la punta del asa toma la sal de un vidrio
      const punta = asa.position;
      vidrios.forEach(v => { const c = v.g.position; if (Math.hypot(punta.x - c.x, punta.y - (c.y - 0.25)) < 0.42 && Math.abs(punta.z - c.z) < 1.3) cargarSal(v.s); });
      // ¿está la punta dentro de la llama?
      const dentro = Math.abs(punta.x - BX) < 0.7 && Math.abs(punta.z) < 1.6 && punta.y > Y_LLAMA + 0.1 && punta.y < Y_LLAMA + 3.6;
      st.enLlama += ((dentro && st.carga ? 1 : 0) - st.enLlama) * Math.min(1, dt * 3);
      ponerElemento(st.enLlama > 0.5 && st.carga ? st.carga : (st.enLlama < 0.2 ? null : st.el));
      const k = st.el ? suave((st.enLlama - 0.3) / 0.7) : 0;
      const col = st.el ? new THREE.Color(SALES[st.el].color) : new THREE.Color('#4F7BFF');
      mCol.uniforms.uColor.value.copy(col); mCol.uniforms.uOp.value = 0.82 * k;
      mExt.uniforms.uOp.value = 0.55 * (1 - 0.7 * k);
      [mExt, mCol, mInt].forEach(m => { m.uniforms.uT.value = t; });
      luzLlama.color.copy(col); luzLlama.intensity = 6 + 10 * k;
      const latido = 1 + Math.sin(t * 11) * 0.03;
      llamaCol.scale.y = 4.1 * latido; llamaExt.scale.y = 2.6 * latido;
      matMuestra.emissive.copy(col).multiplyScalar(0.8 * k);
      // electrón en el esquema de Bohr: absorbe, queda excitado y emite al bajar
      const ciclo = st.el && k > 0.5 ? (st.t % 5) / 5 : 0; // cinco segundos: sube, queda excitado, baja y emite
      let r = radios[0];
      if (ciclo > 0) {
        if (ciclo < 0.25) r = radios[0] + (radios[2] - radios[0]) * suave(ciclo / 0.25);
        else if (ciclo < 0.55) r = radios[2];
        else if (ciclo < 0.7) r = radios[2] + (radios[0] - radios[2]) * suave((ciclo - 0.55) / 0.15);
        const fase = ciclo < 0.25 ? 'absorbe' : ciclo < 0.55 ? 'excitado' : 'emite';
        if (fase !== st.fase) {
          st.fase = fase;
          decirEstado({ absorbe: 'Absorbe calor:\nel electrón sube de nivel', excitado: 'Estado excitado', emite: 'Vuelve a su nivel\ny emite luz' }[fase], { ...OPT, color: fase === 'emite' ? '#7A3E9D' : '#B23A1E' });
          if (fase === 'emite') {
            const pts = []; for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector3(i * 0.05, Math.sin(i * 0.55) * 0.14, 0));
            const onda = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: SALES[st.el].color, transparent: true }));
            const ang = st.t * 1.6;
            onda.position.set(Math.cos(ang) * radios[2], Math.sin(ang) * radios[2], 0.05); onda.rotation.z = ang;
            onda.userData = { vida: 1.2, dir: new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0) };
            bohr.add(onda); st.ondas.push({ onda });
          }
        }
      } else if (st.fase) { st.fase = 0; decirEstado(st.el ? 'Calentándose…' : SIN_CALENTAR); }
      const a = st.t * 1.6;
      elec.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      st.ondas = st.ondas.filter(f => {
        if (f.onda) {
          f.onda.userData.vida -= dt; f.onda.position.addScaledVector(f.onda.userData.dir, dt * 2.2); f.onda.material.opacity = Math.max(0, f.onda.userData.vida / 1.2);
          if (f.onda.userData.vida <= 0) { bohr.remove(f.onda); f.onda.geometry.dispose(); f.onda.material.dispose(); return false; }
        } else if (f.etiqueta) {
          f.etiqueta.userData.vida -= dt; f.etiqueta.material.opacity = Math.min(1, f.etiqueta.userData.vida);
          if (f.etiqueta.userData.vida <= 0) { raiz.remove(f.etiqueta); f.etiqueta.material.dispose(); return false; }
        }
        return true;
      });
      // fuegos artificiales
      st.fuegos = st.fuegos.filter(f => {
        f.t += dt;
        const kk = Math.min(1, f.t / 0.9);
        const p = f.desde.clone().lerp(f.hasta, suave(kk));
        if (parts.length < MAXC) parts.push({ p, v: new THREE.Vector3(rnd(-0.2, 0.2), -0.6, 0), vida: 0.35, c: new THREE.Color('#E0A33A') });
        if (kk >= 1) { estallar(f); return false; }
        return true;
      });
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i];
        q.vida -= dt * 0.42; q.v.y -= dt * 1.0; q.v.multiplyScalar(1 - dt * 0.6); q.p.addScaledVector(q.v, dt);
        if (q.vida <= 0) parts.splice(i, 1);
      }
      for (let i = 0; i < MAXC; i++) {
        const q = parts[i];
        if (q) { pos[3 * i] = q.p.x; pos[3 * i + 1] = q.p.y; pos[3 * i + 2] = q.p.z; colA[4 * i] = q.c.r; colA[4 * i + 1] = q.c.g; colA[4 * i + 2] = q.c.b; colA[4 * i + 3] = Math.max(0, Math.min(1, q.vida * 1.4)); }
        else { pos[3 * i + 1] = -999; colA[4 * i + 3] = 0; }
      }
      chispasGeo.attributes.position.needsUpdate = true; chispasGeo.attributes.color.needsUpdate = true;
    },
    salir() {
      clk.limpiar();
      while (lineas.children.length) { const c = lineas.children.pop(); c.geometry.dispose(); c.material.dispose(); }
      des.forEach(x => x.dispose());
      st.ondas.forEach(f => { if (f.onda) { f.onda.geometry.dispose(); f.onda.material.dispose(); } });
    },
    caja: () => CAJA.clone(),
  };
}
