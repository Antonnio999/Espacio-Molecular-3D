// Ensayo a la llama: cada elemento da a la llama colores propios (modelo de Bohr: los electrones emiten luz al volver a su nivel).
// La muestra se lleva a la llama tocando un vidrio de reloj del mesón, o arrastrando el asa con el mouse.
import * as THREE from 'three';
import { h, seccion, boton, controlesPantalla, instruccion } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, rnd, crearClickeables } from '../comun.js';
import { colorLuz, texturaSuave, suave } from './util.js';
import { microtex } from '../../microtex.js';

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
// color con el que se ve cada sal en el pocillo: blanquecino con un toque del color que da a la llama
const colorSal = (s) => new THREE.Color('#F2F2EE').lerp(new THREE.Color(SALES[s].color), 0.42);
// montoncito de granos: posiciones (x, y, z, radio) fijas, así sale siempre igual
const MONTON = [[0, 0.02, 0, 0.13], [0.1, -0.02, 0.05, 0.1], [-0.09, -0.02, 0.06, 0.1], [0.04, -0.02, -0.1, 0.1], [-0.07, -0.03, -0.07, 0.09], [0.13, -0.04, -0.04, 0.08], [0, 0.1, 0.01, 0.09], [-0.14, -0.04, 0.0, 0.08]];

// Llama con transparencia suave en los bordes (se ve bien sobre fondo claro u oscuro, desde cualquier ángulo)
function matLlama(color, opacidad) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color('#FFF6D8') }, uOp: { value: opacidad }, uT: { value: 0 }, uMezcla: { value: 0.35 } },
    vertexShader: `uniform float uT; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 p = position; float y = p.y;
        p.x += (sin(uT*9.0 + y*7.0)*0.05 + sin(uT*15.0 + y*13.0)*0.025) * y;
        p.z += sin(uT*7.0 + y*6.0)*0.04*y;
        vY = y; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uCore; uniform float uOp; uniform float uMezcla; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(f, 1.3) * smoothstep(1.0, 0.45, vY) * smoothstep(0.0, 0.05, vY);
        vec3 c = mix(uColor, uCore, pow(f, 4.0) * uMezcla);
        gl_FragColor = vec4(c, a * uOp);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
}
function geoLlama() {
  const perfil = [[0, 0], [0.32, 0.05], [0.44, 0.18], [0.45, 0.34], [0.38, 0.52], [0.26, 0.7], [0.12, 0.88], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(perfil, 40);
}

export function escenaLlama(app, grupo) {
  const st = { el: null, carga: null, t: 0, enLlama: 0, fase: 0, fuegos: [], ondas: [], arrastre: null, auto: null };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const add = (o) => { raiz.add(o); return o; };

  // mesón de laboratorio
  const meson = add(new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 5.5), mat({ color: '#E6EAF0', roughness: 0.55 }))); des.push(meson.geometry); meson.position.set(0, MESA - 0.2, 0);

  // mechero
  const BX = -3;
  const metal = mat({ color: '#8A93A3', metalness: 0.7, roughness: 0.3 });
  const base = add(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.3, 32), metal)); base.position.set(BX, MESA + 0.15, 0); des.push(base.geometry);
  const tubo = add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 2.4, 24), metal)); tubo.position.set(BX, MESA + 1.5, 0); des.push(tubo.geometry);
  const anillo = add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 24), mat({ color: '#C8803C', metalness: 0.6, roughness: 0.35 }))); anillo.position.set(BX, MESA + 0.75, 0); des.push(anillo.geometry);
  const manguera = add(new THREE.Mesh(GEO.cil, mat({ color: '#E0571F', roughness: 0.6 }))); ponerCilindro(manguera, new THREE.Vector3(BX - 0.3, MESA + 0.35, 0), new THREE.Vector3(BX - 3, MESA + 0.08, -1.5), 0.08);
  const Y_LLAMA = MESA + 2.7;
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
  const geoVidrio = new THREE.SphereGeometry(0.42, 24, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38); des.push(geoVidrio);
  const matVid = new THREE.MeshStandardMaterial({ color: '#DDEAF5', transparent: true, opacity: 0.55, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }); des.push(matVid);
  const vidrios = Object.entries(SALES).map(([s, d], i) => {
    const g = new THREE.Group(); g.position.set(VX0 + i * VDX, MESA + 0.42, VZ); add(g);
    const v = new THREE.Mesh(geoVidrio, matVid); g.add(v);
    // la sal: un montoncito de granos opacos (material estándar, grano de microtextura); el vidrio sigue transparente
    const matSal = mat({ color: colorSal(s), roughness: 0.9, map: microtex.grano(), transparent: false, opacity: 1 });
    const polvo = new THREE.Group(); polvo.position.y = -0.3;
    MONTON.forEach(([x, y, z, r]) => { const b = new THREE.Mesh(GEO.esfera, matSal); b.scale.set(r * 1.25, r, r * 1.25); b.position.set(x, y, z); polvo.add(b); });
    g.add(polvo);
    g.scale.setScalar(1.3);
    // el nombre va delante del pocillo, abajo, sobre el mesón (nunca al centro de la escena)
    const et = letrero(s, 0.46); et.userData.prio = 2; et.userData.minPx = 15; et.position.set(g.position.x, MESA + 0.3, VZ + 1.15); add(et);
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
  [[0, 0, 0, 0.085], [0.07, 0.03, 0.03, 0.06], [-0.06, 0.02, -0.04, 0.06], [0.01, 0.07, -0.02, 0.055]].forEach(([x, y, z, r]) => { const b = new THREE.Mesh(GEO.esfera, matMuestra); b.scale.setScalar(r); b.position.set(x, y, z); muestra.add(b); });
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
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 120), new THREE.MeshBasicMaterial({ color: '#AEB9CE' }));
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
  const caja = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.9, 0.6), mat({ color: '#F4F6F9', roughness: 0.5 })); des.push(caja.geometry); espec.add(caja);
  const pant = new THREE.Mesh(new THREE.BoxGeometry(8.0, 1.2, 0.62), mat({ color: '#1B2130', roughness: 0.6 })); des.push(pant.geometry); pant.position.y = -0.15; espec.add(pant);
  const ESC_X = (nm) => -3.8 + ((nm - 380) / 400) * 7.6;
  for (let nm = 380; nm < 780; nm += 8) { // arcoíris tenue de referencia
    const b = new THREE.Mesh(new THREE.BoxGeometry(7.6 / 50 + 0.005, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: colorLuz(nm + 4), transparent: true, opacity: 0.45 }));
    b.position.set(ESC_X(nm + 4), -0.62, 0.32); b.userData.propio = true; espec.add(b);
  }
  // la escala: solo los números, con la unidad una vez al final (en un celular se agrandan y con «nm» en cada uno se pisaban).
  // Van sobre la caja clara, igual en todas las paletas: por eso su tono es fijo
  [[400, '400'], [500, '500'], [600, '600'], [700, '700'], [770, 'nm']].forEach(([nm, t]) => { const s = spriteTexto(t, 0.3, { color: '#3F4A5E', contorno: '#F4F6F9', tam: 40, padding: 8, fijo: true }); s.userData.letrero = true; s.position.set(ESC_X(nm), 0.62, 0.34); espec.add(s); });
  const lineas = new THREE.Group(); lineas.position.z = 0.33; espec.add(lineas);
  const tEsp = add(letrero('Espectroscopio: colores que emite el elemento', 0.58)); tEsp.position.set(1.7, 7.35, -0.4);

  // fuegos artificiales: partículas de color sobre el fondo (sin cielo pintado)
  const mortero = add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.2, 20), mat({ color: '#5B667A', roughness: 0.5 }))); mortero.position.set(-8.2, MESA + 0.6, 0); des.push(mortero.geometry);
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
    st.carga = s; muestra.visible = true; matMuestra.color.copy(colorSal(s));
    cambiarTexto(etSal, SALES[s].sal, { ...OPT, borde: '#9DB8E8' }); etSal.visible = true;
    const v = vidrios.find(x => x.s === s);
    marca.position.set(v.g.position.x, MESA + 0.06, v.g.position.z); marca.visible = true;
  }
  function ponerElemento(s) {
    if (st.el === s) return;
    st.el = s; st.fase = 0;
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
  app.encuadrarLibre(new THREE.Box3(new THREE.Vector3(-11, MESA - 1.4, -0.5), new THREE.Vector3(11.5, 7.8, 0.5)), new THREE.Vector3(0, 0.12, 1), 1.02);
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
    alTocar(ray) { clk.alTocar(ray); },
    actualizar(dt, t) {
      st.t += dt;
      clk.actualizar(dt, t);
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
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
}
