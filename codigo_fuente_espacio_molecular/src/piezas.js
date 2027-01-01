// Piezas macroscópicas procedurales (Fase 9B): la "maqueta de museo". Vasos, matraces y probetas de vidrio torneado,
// cajas con bordes redondeados, cables en tubo, remates y una valla de hierro que se oxida. Todo sale de geometría y
// de micro-texturas dibujadas por código (cero imágenes).
//
// Medidas: 1 unidad de three.js = 1 cm (D11). Un vaso de 250 mL mide unas 9,5 unidades de alto.
// Cada escena pide su propia fábrica con crearPiezas(app) y la libera con P.dispose() al salir (geometrías y materiales).
// Las piezas NO pasan por lotes.js (no llevan userData.molde) y respetan reposo.js: quien las anima llama app.despertar().
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LIVIANO } from './dispositivo.js';
import { microtex } from './microtex.js';
import { PERFILES, pared, acabado, orillar, vidrio, conFondo, azar as azarFijo } from './arte3d.js';

/* ---------- estado común: calidad del vidrio y de las sombras ---------- */
// transmisión (vidrio que refracta lo de atrás): apagada desde la 1.4.1. Obligaba a dibujar la escena dos veces y se perdía en las
// paletas oscuras; el vidrio de arte3d.js se ve en las 6. Se conserva por si se quiere forzar (la prueba visual lo hace).
// Las sombras de las piezas solo se ven con el piso encendido (D8). Si el equipo anda a menos de 30 cuadros por segundo durante 3 s, ambas se apagan.
const estado = { transmision: false, sombras: true, degradado: false, vigilar: true };
const vivas = new Set(); // fábricas con piezas en pantalla
let preparado = false;

function pisoVisible(app) { return !!(app.piso && app.piso.visible); }

// una sola vez por sesión: engancha el piso (btnPiso no pasa por Ajustes) y arranca el vigilante de rendimiento
export function prepararVisual(app) {
  if (preparado) return app.piezas;
  preparado = true;
  const original = app.ponerPiso;
  app.ponerPiso = (v) => { original(v); for (const P of vivas) P.refrescar(); app.despertar(); };
  let malos = 0;
  setInterval(() => {
    if (!estado.vigilar || estado.degradado || !vivas.size || document.hidden) { malos = 0; return; }
    const fps = app.calidad && app.calidad.fps;
    // en reposo no se dibuja y ese número ya no dice nada
    if (!fps || app.reposo.quieto) { malos = 0; return; }
    malos = fps < 30 ? malos + 1 : 0;
    if (malos >= 3) degradar(app);
  }, 1000);
  app.piezas = { estado, degradar: () => degradar(app), refrescar: () => { for (const P of vivas) P.refrescar(); app.despertar(); }, vivas: () => vivas.size };
  return app.piezas;
}

function degradar(app) {
  if (estado.degradado) return;
  estado.degradado = true; estado.transmision = false; estado.sombras = false;
  for (const P of vivas) { P.simplificarVidrio(); P.refrescar(); }
  app.despertar();
}

const V2 = (x, y) => new THREE.Vector2(x, y);

export function crearPiezas(app) {
  prepararVisual(app);
  const des = [];                 // todo lo que hay que liberar
  const cacheGeo = new Map(), cacheMat = new Map();
  const vidrios = [];             // { malla, opc } para cambiar a vidrio simple si cae el rendimiento
  const sombreadas = [];          // mallas que proyectan sombra
  const contactos = [];           // sombras de contacto
  const guardar = (x) => { des.push(x); return x; };
  const geo = (clave, hacer) => { if (!cacheGeo.has(clave)) cacheGeo.set(clave, guardar(hacer())); return cacheGeo.get(clave); };
  const mat = (clave, hacer) => { if (!cacheMat.has(clave)) cacheMat.set(clave, guardar(hacer())); return cacheMat.get(clave); };
  const seg = LIVIANO ? 24 : 40;

  /* ----- materiales ----- */
  const M = {
    // vidrio: el de dos pasadas (arte3d.js) o, si se fuerza, el de transmisión
    vidrio(opc = {}) {
      const { color = '#E6F1FB', opacidad = 0.22 } = opc;
      if (estado.transmision) {
        return guardar(new THREE.MeshPhysicalMaterial({ color, transmission: 0.9, roughness: 0.05, thickness: 0.2, ior: 1.5, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide }));
      }
      return guardar(vidrio({ tono: color, opacidad }));
    },
    agua: (color = '#4C9BE0') => mat('agua|' + color, () => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.4, roughness: 0.06, metalness: 0, depthWrite: false, envMapIntensity: 1 })),
    metal: (color) => mat('metal|' + color, () => new THREE.MeshStandardMaterial({ ...acabado('metal', color), map: microtex.grano() })),
    plastico: (color = '#2B5FD9') => mat('plastico|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.55, envMapIntensity: 0.8 })),
    madera: (color) => mat('madera|' + color, () => new THREE.MeshStandardMaterial({ ...acabado('madera', color), map: microtex.vetas() })),
    // el color de las partículas (sal, azúcar): blancas, con el brillo de un cristalito
    cristal: (color) => mat('cristal|' + color, () => new THREE.MeshStandardMaterial(acabado('cristal', color))),
  };

  /* ----- sombras ----- */
  const P = {
    mat: M, guardar,
    // marca una pieza (y sus hijas) para que proyecte y reciba sombra cuando el piso esté encendido
    sombrear(obj) { obj.traverse((o) => { if (o.isMesh) sombreadas.push(o); }); P.refrescar(); return obj; },
    refrescar() {
      const con = estado.sombras && pisoVisible(app);
      for (const m of sombreadas) { m.castShadow = con; m.receiveShadow = con; }
      // sin piso, una mancha suave bajo la pieza hace de sombra (sin dibujar nada extra)
      for (const c of contactos) c.visible = !pisoVisible(app);
    },
    // mancha de sombra de contacto bajo una pieza: radio en cm
    contacto(rx, rz = rx, y = 0.02) {
      const g = geo('contacto', () => { const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); return q; });
      const m = mat('contacto', () => new THREE.MeshBasicMaterial({ map: microtex.contacto(), transparent: true, depthWrite: false, toneMapped: false }));
      const s = new THREE.Mesh(g, m);
      s.scale.set(rx * 2.6, 1, rz * 2.6); s.position.y = y; s.renderOrder = -1;
      contactos.push(s); P.refrescar();
      return s;
    },

    /* ----- formas ----- */
    // caja con los bordes redondeados (balanzas, mesones, fuentes de poder)
    caja(w, a, d, r = 0.25, material = M.plastico()) {
      const g = geo(`caja|${w}|${a}|${d}|${r}`, () => new RoundedBoxGeometry(w, a, d, 3, Math.min(r, w / 2 - 0.01, a / 2 - 0.01, d / 2 - 0.01)));
      return new THREE.Mesh(g, material);
    },
    // vaso, matraz o probeta de vidrio torneado. radio y alto en cm; interior = por dónde puede subir el agua
    recipiente({ tipo = 'vaso', radio = 3.5, alto = 9.5, grosor = 0.18, fondo = 0.35, vidrio: propio } = {}) {
      const clave = `rec|${tipo}|${radio}|${alto}|${grosor}|${fondo}`;
      const g = geo(clave, () => new THREE.LatheGeometry(PERFILES[tipo](radio, alto, grosor, fondo).map(([x, y]) => V2(x, y)), seg));
      const malla = conFondo(new THREE.Mesh(g, propio || M.vidrio()));
      malla.renderOrder = 2;
      vidrios.push({ malla, opc: propio ? null : {} });
      const grupo = new THREE.Group(); grupo.add(malla);
      grupo.userData.interior = { radio: tipo === 'vaso' ? radio - grosor - 0.02 : radio - grosor - 0.1, base: fondo, alto };
      return grupo;
    },
    // cable en tubo: puntos [[x,y,z],…] y radio en cm
    cable(puntos, r = 0.12, material = M.plastico('#E0571F')) {
      const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
      const g = guardar(new THREE.TubeGeometry(curva, Math.max(12, puntos.length * 10), r, LIVIANO ? 6 : 10, false));
      return new THREE.Mesh(g, material);
    },
    // cilindro corto con el borde redondeado (bornes, tapas) y toro fino (aros, bordes de vaso)
    remate(r = 0.5, alto = 0.5, material = M.metal(), bisel = 0.08) {
      const g = geo(`remate|${r}|${alto}|${bisel}`, () => new THREE.LatheGeometry([[0, 0], [r - bisel, 0], [r, bisel], [r, alto - bisel], [r - bisel, alto], [0, alto]].map(([x, y]) => V2(x, y)), LIVIANO ? 16 : 32));
      return new THREE.Mesh(g, material);
    },
    aro(R = 3.5, r = 0.06, material = M.metal()) {
      return new THREE.Mesh(geo(`aro|${R}|${r}`, () => new THREE.TorusGeometry(R, r, 8, seg)), material);
    },

    /* ----- valla de hierro: barras y travesaños con InstancedMesh; el óxido avanza de abajo hacia arriba ----- */
    // n barras verticales (de 'alto' cm) y 2 travesaños. poner(avance 0..1) pinta el óxido: cada barra se oxida un
    // poco más tarde que la anterior y el avance se reparte entre todas, de modo que 0 = hierro limpio y 1 = todo oxidado.
    valla({ barras = 6, alto = 14, separacion = 2.2, grosor = 0.8 } = {}) {
      const ancho = Math.max(1, barras - 1) * separacion + grosor + 1;
      // el atributo del óxido va en la geometría (uno por instancia): cada InstancedMesh usa el suyo
      const geoB = guardar(new RoundedBoxGeometry(grosor, alto, grosor, 3, grosor * 0.28));
      const geoR = guardar(new RoundedBoxGeometry(ancho, grosor * 0.9, grosor * 0.9, 3, grosor * 0.25));
      const aB = new THREE.InstancedBufferAttribute(new Float32Array(barras), 1), aR = new THREE.InstancedBufferAttribute(new Float32Array(2), 1);
      geoB.setAttribute('aOx', aB); geoR.setAttribute('aOx', aR);
      const matV = guardar(new THREE.MeshStandardMaterial({ color: '#8E97A6', metalness: 0.6, roughness: 0.48, map: microtex.grano(), envMapIntensity: 1 }));
      const texOx = microtex.oxido();
      matV.onBeforeCompile = (sh) => {
        sh.uniforms.mapOxido = { value: texOx };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOx;\nvarying float vOx;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOx = aOx;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mapOxido;\nvarying float vOx;')
          .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\nvec3 txOx = texture2D(mapOxido, vMapUv * 1.7).rgb;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.24, 0.08) * (0.55 + 0.9 * txOx), clamp(vOx, 0.0, 1.0));\n#endif');
        orillar(sh, matV);
      };
      matV.customProgramCacheKey = () => 'valla-oxido';
      const barrasM = new THREE.InstancedMesh(geoB, matV, barras);
      const rielesM = new THREE.InstancedMesh(geoR, matV, 2);
      const m4 = new THREE.Matrix4();
      const x0 = -((barras - 1) * separacion) / 2;
      for (let i = 0; i < barras; i++) { m4.makeTranslation(x0 + i * separacion, alto / 2, 0); barrasM.setMatrixAt(i, m4); }
      [alto * 0.28, alto * 0.74].forEach((y, i) => { m4.makeTranslation(0, y, grosor * 0.2); rielesM.setMatrixAt(i, m4); });
      barrasM.frustumCulled = rielesM.frustumCulled = false;
      const grupo = new THREE.Group(); grupo.add(barrasM, rielesM);
      grupo.userData.valla = { ancho, alto, barras };
      grupo.userData.poner = (avance) => {
        const a = Math.max(0, Math.min(1, avance));
        // abajo se oxida primero (donde llega la humedad): una franja que sube con el avance
        for (let i = 0; i < barras; i++) {
          const retraso = barras > 1 ? (i / (barras - 1)) * 0.35 : 0;
          aB.setX(i, Math.max(0, Math.min(1, (a - retraso) / 0.65)));
        }
        aR.setX(0, Math.max(0, Math.min(1, a * 1.3))); aR.setX(1, Math.max(0, Math.min(1, (a - 0.2) * 1.3)));
        aB.needsUpdate = aR.needsUpdate = true;
      };
      grupo.userData.poner(0);
      return grupo;
    },

    // vuelve a poner el vidrio simple en las piezas ya armadas (si el rendimiento cayó)
    simplificarVidrio() {
      for (const v of vidrios) {
        if (!v.malla.material.isMeshPhysicalMaterial) continue;
        v.malla.material.dispose(); v.malla.material = guardar(vidrio());
        conFondo(v.malla);
      }
    },
    // libera todo lo de esta fábrica (geometrías, materiales): las micro-texturas son comunes y se quedan
    dispose() {
      vivas.delete(P);
      des.forEach((x) => x.dispose());
      des.length = 0; vidrios.length = 0; sombreadas.length = 0; contactos.length = 0; cacheGeo.clear(); cacheMat.clear();
    },
  };
  vivas.add(P);
  return P;
}

/* ====================================================================================================================
   EL LABORATORIO (1.4.1): los instrumentos que comparten las escenas. Cada función recibe un «dueño» con guardar() (el taller
   de la escena, tl, o una fábrica P de crearPiezas): ahí queda anotado todo lo que hay que soltar al salir.
   Reglas: ninguna graduación lleva números (sería inventar un volumen), el líquido hace menisco hacia abajo y nada adelanta
   el resultado: lo encendido, lo caliente y lo que burbujea lo pide siempre la escena.
   ==================================================================================================================== */
const SEG = LIVIANO ? 24 : 40;
const lados = (r) => (r < 0.6 ? Math.round(SEG * 0.7) : SEG); // lo chico no necesita tantos
export const torno = (perfil, seg = SEG) => new THREE.LatheGeometry(perfil.map(([x, y]) => V2(x, y)), seg);
const suave = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// lo que varias piezas de una misma escena comparten (una forma, un material): se hace una vez y se suelta con ella
const COMUN = new WeakMap();
function comun(tl, clave, hacer) {
  if (!COMUN.has(tl)) COMUN.set(tl, new Map());
  const m = COMUN.get(tl);
  if (!m.has(clave)) { const x = tl.guardar(hacer()); m.set(clave, x); x.addEventListener('dispose', () => m.delete(clave)); }
  return m.get(clave);
}
const enGrupo = (tl, { x = 0, y = 0, z = 0, padre = tl.raiz } = {}) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
const pieza = (geo, m, padre, x = 0, y = 0, z = 0, orden = 0) => { const o = conFondo(new THREE.Mesh(geo, m)); o.position.set(x, y, z); o.renderOrder = orden; padre.add(o); return o; };
// zona que se toca aunque no se vea ni se dibuje: para lo que en el celular queda más chico que un dedo
export const zonaToque = (tl, w, a, d, padre, x = 0, y = 0, z = 0) => pieza(tl.guardar(new THREE.BoxGeometry(w, a, d)), comun(tl, 'zona', () => new THREE.MeshBasicMaterial({ visible: false })), padre, x, y, z);
export const sinToque = (o) => { o.traverse((q) => { q.raycast = () => {}; }); return o; };

/* ---------- varias formas en una sola malla ---------- */
const _pz = new THREE.Vector3(), _mz = new THREE.Matrix4(), _nz = new THREE.Matrix3(), _qz = new THREE.Quaternion(), _ez = new THREE.Euler(), _sz = new THREE.Vector3();
/** piezas: [[forma, [x, y, z], [giro x, y, z], escala], …]. Las formas de partida se sueltan; conserva las vetas y el grano (uv). */
export function juntar(piezas) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const [geo, en = [0, 0, 0], giro = [0, 0, 0], escala = 1] of piezas) {
    const { position: P, normal: N, uv: U } = geo.attributes, v0 = pos.length / 3;
    _mz.compose(_pz.set(...en), _qz.setFromEuler(_ez.set(...giro)), Array.isArray(escala) ? _sz.set(...escala) : _sz.setScalar(escala)); _nz.getNormalMatrix(_mz);
    for (let i = 0; i < P.count; i++) {
      _pz.fromBufferAttribute(P, i).applyMatrix4(_mz); pos.push(_pz.x, _pz.y, _pz.z);
      _pz.fromBufferAttribute(N, i).applyMatrix3(_nz).normalize(); nor.push(_pz.x, _pz.y, _pz.z);
      uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    for (let i = 0, n = geo.index ? geo.index.count : P.count; i < n; i++) idx.push(v0 + (geo.index ? geo.index.getX(i) : i));
    geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(idx);
  return g;
}
/** Igual que juntar(), pero cada forma con su color: [[pieza, '#color'], …]. El material va con vertexColors y sin color propio. */
export function juntarTonos(lista) {
  const c = new THREE.Color(), tonos = [];
  for (const [[geo], tono] of lista) { c.set(tono); for (let i = 0; i < geo.attributes.position.count; i++) tonos.push(c.r, c.g, c.b); }
  const g = juntar(lista.map(([p]) => p));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tonos, 3));
  return g;
}
// caja de bordes redondeados con pocas caras (108 triángulos) y un tubo por un camino
export const cajita = (w, a, d, r = Math.min(w, a, d) * 0.18) => new RoundedBoxGeometry(w, a, d, 1, Math.min(r, w / 2 - 1e-3, a / 2 - 1e-3, d / 2 - 1e-3));
export const manga = (puntos, r, n = LIVIANO ? 6 : 10, pasos = puntos.length * 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), pasos, r, n, false);

/* ---------- formas de vidrio ---------- */
// el pico de un vaso: el labio se estira hacia un lado. LatheGeometry gira desde +z hacia +x: el ángulo se mide igual
export function geoVaso(r, alto, { grosor = Math.min(0.18, r * 0.055), fondo = Math.min(alto * 0.06, r * 0.11), pico = -1.7, seg = lados(r) } = {}) {
  const g = torno(PERFILES.vaso(r, alto, grosor, fondo), seg);
  if (pico === null) return g;
  const P = g.attributes.position, cae = Math.min(alto * 0.2, r * 0.3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), R = Math.hypot(x, z); if (y < alto - cae || R < r * 0.5) continue;
    let d = Math.abs(Math.atan2(x, z) - pico); d = Math.min(d, 2 * Math.PI - d);
    const k = Math.exp(-((d / 0.26) ** 2)) * suave(y, alto - cae, alto) * r * 0.17;
    P.setXYZ(i, x * (1 + k / R), y - k * 0.15, z * (1 + k / R));
  }
  return g;
}
// rayas de una graduación, sin números: [altura, largo en radianes] sobre una pared recta, a la derecha del frente
export function geoRayas(r, alturas, { desde = 0.1, grueso = Math.max(0.012, r * 0.016), largo = 0.3 } = {}) {
  const pos = [], nor = [], idx = [], N = 5;
  alturas.forEach((y, k) => {
    const L = largo * (k % 5 === 4 ? 1.7 : 1), v0 = pos.length / 3;
    for (let i = 0; i <= N; i++) { const a = desde + (L * i) / N, s = Math.sin(a), c = Math.cos(a); for (const dy of [-0.5, 0.5]) { pos.push(s * r, y + dy * grueso, c * r); nor.push(s, 0, c); } }
    for (let i = 0; i < N; i++) { const a = v0 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
const matRaya = (tl) => comun(tl, 'raya', () => new THREE.MeshBasicMaterial({ color: '#7F8FA6', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));

/* ---------- líquido ---------- */
// Sigue la pared del envase por dentro (recta, cónica o redonda) y hace menisco: en el borde trepa por el vidrio y al centro queda
// en su altura, que es donde se lee. g.userData.nivel(h, { cumulo }): h es la altura del centro; cumulo > 0 es un polvo amontonado.
const MENISCO = [1, 0.97, 0.9, 0.76, 0];
export function geoLiquido(perfil, seg = SEG) {
  const P0 = perfil.map(([r, y]) => [r * 0.992, y]), W = P0.length + 1, F = W + MENISCO.length, g = new THREE.BufferGeometry();
  const pos = new Float32Array(F * (seg + 1) * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = [];
  for (let f = 0; f < F; f++) for (let j = 0; j <= seg; j++) {
    const v = (f * (seg + 1) + j) * 3, tono = f < W ? 1 : f === W ? 1.5 : 1.2; // la superficie, un poco más clara que el cuerpo
    col[v] = col[v + 1] = col[v + 2] = tono;
    if (f < F - 1 && f !== W - 1 && j < seg) { const a = v / 3, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const radio = (y) => { for (let i = 1; i < P0.length; i++) if (y <= P0[i][1]) { const [r0, y0] = P0[i - 1], [r1, y1] = P0[i]; return y1 - y0 < 1e-6 ? r1 : r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0)); } return P0[P0.length - 1][0]; };
  const tope = P0[P0.length - 1][1], piso = P0[0][1], filas = Array.from({ length: F }, () => [0, 0]), caras = [];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  let antes = '';
  g.userData.radio = radio;
  g.userData.nivel = (h, { cumulo = 0 } = {}) => {
    h = Math.min(tope, Math.max(piso + 1e-3, h));
    const clave = h.toFixed(4) + cumulo; if (clave === antes) return; antes = clave;
    const R = radio(h), sube = cumulo ? 0 : Math.min(R * 0.1, 0.15, h - piso), borde = Math.min(tope, h + sube), Rb = radio(borde);
    for (let i = 0; i < W; i++) { const p = P0[Math.min(i, P0.length - 1)], pasa = i === W - 1 || p[1] >= borde; filas[i][0] = pasa ? Rb : p[0]; filas[i][1] = pasa ? borde : p[1]; }
    MENISCO.forEach((q, i) => { const f = filas[W + i], c = suave(q, 0.72, 1); f[0] = Rb * q; f[1] = cumulo ? h + cumulo * R * (1 - q * q) : h + sube * c * c; });
    for (let f = 0; f < F - 1; f++) { const dr = filas[f + 1][0] - filas[f][0], dy = filas[f + 1][1] - filas[f][1], L = Math.hypot(dr, dy); caras[f] = f === W - 1 || L < 1e-6 ? null : [dy / L, -dr / L]; }
    for (let f = 0; f < F; f++) {
      const a = f && f !== W ? caras[f - 1] : null, b = caras[f] && f !== W - 1 ? caras[f] : null, n = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b || [0, f < W ? -1 : 1], L = Math.hypot(...n) || 1;
      for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t), v = (f * (seg + 1) + j) * 3; pos[v] = filas[f][0] * s; pos[v + 1] = filas[f][1]; pos[v + 2] = filas[f][0] * c; nor[v] = (n[0] / L) * s; nor[v + 1] = n[1] / L; nor[v + 2] = (n[0] / L) * c; }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  g.userData.nivel(tope); g.computeBoundingBox(); g.computeBoundingSphere(); // caja del envase lleno: no cambia con el nivel
  return g;
}
/** Líquido dentro de un envase torneado. nivel(h): altura del centro desde la base del envase */
export function liquido(tl, perfil, { color = '#8CC4F0', opacidad = 0.4, padre = tl.raiz, orden = 2, seg = SEG, solido = false } = {}) {
  const geo = tl.guardar(geoLiquido(pared(perfil), seg));
  const mat = tl.guardar(new THREE.MeshStandardMaterial(solido ? { color, roughness: 0.95 }
    : { color, transparent: true, opacity: opacidad, roughness: 0.06, depthWrite: false, vertexColors: true }));
  const malla = pieza(geo, mat, padre, 0, 0, 0, solido ? 0 : orden);
  return { malla, mat, nivel: geo.userData.nivel, radio: geo.userData.radio };
}
// lo que va dentro de un líquido (iones, granos, burbujas) se pinta después que él: se ve entero y con su color, no aguado
export function enLiquido(material) { material.transparent = true; return material; }
export const ORDEN_DENTRO = 2.5; // renderOrder: el líquido va en 2 y el vidrio de adelante en 3 o 4

/* ---------- vasos, matraces y tubos: { g, … } con el origen en la base ---------- */
const vidrioDe = (tl, opacidad = 0.22) => comun(tl, 'vidrio' + opacidad, () => vidrio({ opacidad }));
const medidas = (r, alto) => [Math.min(0.18, r * 0.055), Math.min(alto * 0.06, r * 0.11)]; // grosor y fondo
export function vasoPrecipitado(tl, { r = 1, alto = 2.2, x = 0, y = 0, z = 0, padre = tl.raiz, opacidad = 0.4, rayas = true, pico = -1.7 } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), [grosor, fondo] = medidas(r, alto);
  const liq = liquido(tl, PERFILES.vaso(r, alto, grosor, fondo), { padre: g, opacidad, seg: lados(r) });
  liq.malla.visible = false; // un vaso parte vacío
  const vid = pieza(comun(tl, `vaso|${r}|${alto}|${pico}`, () => geoVaso(r, alto, { pico })), vidrioDe(tl), g, 0, 0, 0, 3);
  if (rayas) sinToque(pieza(comun(tl, `rayas|${r}|${alto}`, () => geoRayas(r * 1.004, Array.from({ length: 9 }, (_, i) => alto * (0.2 + i * 0.075)))), matRaya(tl), g, 0, 0, 0, 3.5));
  g.userData.interior = { radio: r - grosor, base: fondo, alto };
  return { g, liq, vidrio: vid, fondo };
}
export function erlenmeyer(tl, { r = 1.45, alto = 2.8, x = 0, y = 0, z = 0, escala = 1, padre = tl.raiz, color = null, nivel = 0.75, opacidad = 0.4 } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), [grosor, fondo] = medidas(r, alto), perfil = PERFILES.matraz(r, alto, grosor, fondo); g.scale.setScalar(escala);
  const liq = color ? liquido(tl, perfil, { padre: g, color, opacidad }) : null; if (liq) liq.nivel(nivel);
  pieza(comun(tl, `matraz|${r}|${alto}`, () => torno(perfil)), vidrioDe(tl), g, 0, 0, 0, 4);
  return { g, liq, cuello: r * 0.3, alto };
}
// tapón de corcho: cónico, entra un poco en la boca. El origen queda en el borde del vidrio
export const geoCorcho = (r, alto = r * 1.05) => torno([[0, -alto * 0.45], [r * 0.8, -alto * 0.45], [r * 0.86, -alto * 0.4], [r * 1.1, alto * 0.48], [r * 1.04, alto * 0.55], [0, alto * 0.55]]);
export const corcho = (tl, r, padre) => pieza(comun(tl, 'corcho|' + r, () => geoCorcho(r)), comun(tl, 'corcho', () => new THREE.MeshStandardMaterial({ color: '#B98A55', roughness: 0.95, map: microtex.esmerilado() })), padre);
/** Globo puesto en una boca de radio r. inflar(k): de 0 (flojo, caído hacia un lado) a 1. El origen queda en el borde del vidrio */
export const geoGlobo = (n = 18, s = undefined) => torno(new THREE.SplineCurve([[0.24, 0], [0.32, 0.06], [0.55, 0.2], [0.82, 0.46], [0.97, 0.78], [1, 1.05], [0.93, 1.36], [0.74, 1.64], [0.42, 1.81], [0, 1.86]].map(([x, y]) => V2(x, y))).getPoints(n).map((p) => [Math.max(0, p.x), p.y]), s);
export const geoCuelloGlobo = (r, s = undefined) => torno([[r * 1.12, -r * 0.62], [r * 1.24, -r * 0.6], [r * 1.24, -r * 0.46], [r * 1.12, -r * 0.42], [r * 1.12, r * 0.02], [r * 0.95, r * 0.22], [r * 0.6, r * 0.45], [r * 0.5, r * 0.62]], s);
// detalle: [puntos del perfil, vueltas], para cuando van varios juntos y chicos
export function globoDeGoma(tl, r, padre, { color = '#D8565A', detalle = [] } = {}) {
  const g = new THREE.Group(); padre.add(g);
  const goma = comun(tl, 'goma|' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.32, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  pieza(comun(tl, `cuelloGlobo|${r}|${detalle[1]}`, () => geoCuelloGlobo(r, detalle[1])), comun(tl, 'gomaFirme|' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide })), g);
  const cuerpo = pieza(comun(tl, `globo|${detalle}`, () => geoGlobo(...detalle)), goma, g, 0, r * 0.4, 0, 5);
  return {
    g, cuerpo, goma,
    // rx, ry: radio y medio alto del globo, en las medidas del envase
    medir(rx, ry) { const flojo = 1 - suave(rx, r * 0.7, r * 1.5); cuerpo.scale.set(rx, ry * 1.075, rx * (1 - 0.35 * flojo)); cuerpo.rotation.z = -0.75 * flojo; },
  };
}
export function tuboEnsayo(tl, { r = 0.85, alto = 4.5, x = 0, y = 0, z = 0, padre = tl.raiz, vidrioPropio = null, color = null, opacidad = 0.34 } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), grosor = medidas(r, alto)[0], perfil = PERFILES.tubo(r, alto, grosor);
  const liq = color ? liquido(tl, perfil, { padre: g, color, opacidad }) : null;
  pieza(comun(tl, `tubo|${r}|${alto}`, () => torno(perfil)), vidrioPropio || vidrioDe(tl), g, 0, 0, 0, 4);
  return { g, liq, radio: r - grosor, perfil };
}
// gradilla de madera: base, dos costados y una tabla con un hoyo por tubo. xs: dónde va cada tubo; el origen, en el mesón
export function geoGradilla(xs, r, { alto = 2, fondo = r * 2.9, aire = 1.12 } = {}) {
  const x0 = Math.min(...xs) - r * 2, x1 = Math.max(...xs) + r * 2, ancho = x1 - x0, cx = (x0 + x1) / 2, t = Math.min(0.22, r * 0.26);
  const tabla = new THREE.Shape([[x0, -fondo / 2], [x1, -fondo / 2], [x1, fondo / 2], [x0, fondo / 2]].map(([x, y]) => V2(x, y)));
  xs.forEach((x) => { const h = new THREE.Path(); h.absarc(x, 0, r * aire, 0, Math.PI * 2, true); tabla.holes.push(h); });
  const plancha = new THREE.ExtrudeGeometry(tabla, { depth: t * 0.7, bevelEnabled: true, bevelThickness: t * 0.15, bevelSize: t * 0.15, bevelSegments: 1, curveSegments: LIVIANO ? 8 : 14 });
  const U = plancha.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 0.12, U.getY(i) * 0.3); // las vetas, a la escala de la tabla
  return juntar([
    [cajita(ancho, t, fondo), [cx, t / 2, 0]], [plancha, [0, alto, 0], [-Math.PI / 2, 0, 0]],
    [cajita(t, alto, fondo * 0.86), [x0 + t * 0.6, alto / 2, 0]], [cajita(t, alto, fondo * 0.86), [x1 - t * 0.6, alto / 2, 0]],
  ]);
}
export const matMadera = (tl, color) => comun(tl, 'madera|' + color, () => new THREE.MeshStandardMaterial({ ...acabado('madera', color), map: microtex.vetas() }));
export const matMetal = (tl, nombre = 'metal', color = undefined) => comun(tl, `${nombre}|${color}`, () => new THREE.MeshStandardMaterial({ ...acabado(nombre, color), map: microtex.grano() }));
export const gradilla = (tl, xs, r, { y = 0, padre = tl.raiz, ...op } = {}) => sinToque(pieza(tl.guardar(geoGradilla(xs, r, op)), matMadera(tl, '#C39C6B'), padre, 0, y));

/* ---------- envases con tapa y etiqueta: 'botella' | 'frasco' | 'botica' | 'bidon' ---------- */
const TAPA = { botella: [0.42, 0.88, 0.16], frasco: [0.94, 0.86, 0.2], botica: [0.62, 0.9, 0.2], bidon: [0.5, 0.89, 0.16] }; // radio (en radios del envase), dónde parte y cuánto mide (en altos)
export const geoTapa = (forma, r, alto) => { const [q, desde, mide] = TAPA[forma], R = r * q, h = alto * mide, b = Math.min(R, h) * 0.16, y = alto * desde; return torno([[R * 0.9, y], [R, y], [R, y + h - b], [R - b, y + h], [0, y + h]], lados(r)); };
const ETIQUETA = { botella: [0.16, 0.48], frasco: [0.2, 0.62], botica: [0.14, 0.44], bidon: [0.1, 0.37] };
export function geoEtiqueta(forma, r, alto) { const [a, b] = ETIQUETA[forma]; const g = new THREE.CylinderGeometry(r * 1.012, r * 1.012, alto * (b - a), LIVIANO ? 10 : 16, 1, true, -0.95, 1.9); g.translate(0, alto * (a + b) / 2, 0); return g; }
/** Envase de vidrio (o de plástico, con `pared`). contenido: { color, nivel 0–1, solido, opacidad } · tapa y etiqueta: su color, o null para no ponerla */
export function envase(tl, { forma = 'frasco', r = 0.5, alto = 1.2, x = 0, y = 0, z = 0, padre = tl.raiz, contenido = null, tapa = '#5B667A', etiqueta = '#F4F1E8', opaco = null } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), [grosor, fondo] = medidas(r, alto), perfil = PERFILES[forma](r, alto, grosor, fondo);
  let cont = null;
  if (contenido && !opaco) { cont = liquido(tl, perfil, { padre: g, seg: lados(r), color: contenido.color, opacidad: contenido.opacidad ?? 0.4, solido: contenido.solido }); cont.nivel(alto * (contenido.nivel ?? 0.6), { cumulo: contenido.solido ? 0.18 : 0 }); }
  const m = opaco ? comun(tl, 'plastico|' + opaco, () => new THREE.MeshStandardMaterial({ color: opaco, roughness: 0.5 })) : vidrioDe(tl);
  const cuerpo = pieza(comun(tl, `${forma}|${r}|${alto}`, () => torno(perfil, lados(r))), m, g, 0, 0, 0, opaco ? 0 : 3);
  const capuchon = tapa ? pieza(comun(tl, `tapa|${forma}|${r}|${alto}`, () => geoTapa(forma, r, alto)), comun(tl, 'tapa|' + tapa, () => new THREE.MeshStandardMaterial({ color: tapa, roughness: 0.5 })), g) : null;
  const papel = etiqueta ? pieza(comun(tl, `etiqueta|${forma}|${r}|${alto}`, () => geoEtiqueta(forma, r, alto)), comun(tl, 'etiqueta|' + etiqueta, () => new THREE.MeshStandardMaterial({ color: etiqueta, roughness: 0.9 })), g) : null;
  return { g, cuerpo, contenido: cont, tapa: capuchon, etiqueta: papel, perfil };
}

/* ---------- tazas y vasos opacos ---------- */
// loza con pie y pared gruesa, lata con borde doblado y cintura, vaso cónico de plumavit. Todos con interior: el líquido sigue su pared
const PERFIL_TAZA = {
  loza: (r, a) => [[0, 0.05 * r], [0.62 * r, 0.05 * r], [0.68 * r, 0], [0.78 * r, 0], [0.9 * r, 0.09 * r], [0.97 * r, 0.27 * r], [r, 0.6 * r], [r, a - 0.07 * r], [0.985 * r, a - 0.02 * r], [0.95 * r, a], [0.915 * r, a - 0.02 * r], [0.9 * r, a - 0.07 * r], [0.9 * r, 0.6 * r], [0.86 * r, 0.32 * r], [0.74 * r, 0.17 * r], [0, 0.13 * r]],
  lata: (r, a) => [[0, 0.04 * r], [0.86 * r, 0.04 * r], [0.9 * r, 0], [0.97 * r, 0], [r, 0.04 * r], [r, 0.1 * r], [0.965 * r, 0.15 * r], ...[0.36, 0.46, 0.56].flatMap((k) => [[0.965 * r, (k - 0.035) * a], [0.99 * r, k * a], [0.965 * r, (k + 0.035) * a]]), [0.965 * r, a - 0.13 * r], [r, a - 0.09 * r], [1.01 * r, a - 0.04 * r], [0.98 * r, a], [0.945 * r, a - 0.03 * r], [0.94 * r, a - 0.12 * r], [0.94 * r, 0.1 * r], [0, 0.08 * r]],
  plumavit: (r, a) => [[0, 0.09 * r], [0.6 * r, 0.09 * r], [0.66 * r, 0], [0.73 * r, 0], [0.77 * r, 0.04 * r], [0.96 * r, a - 0.2 * r], [1.03 * r, a - 0.16 * r], [1.05 * r, a - 0.06 * r], [1.0 * r, a], [0.93 * r, a - 0.02 * r], [0.88 * r, a - 0.1 * r], [0.7 * r, 0.26 * r], [0.62 * r, 0.18 * r], [0, 0.17 * r]],
};
export const geoTaza = (forma, r, alto, asa = forma === 'loza') => juntar([[torno(PERFIL_TAZA[forma](r, alto))],
  ...(asa ? [[manga([[-0.93, 0.8], [-1.22, 0.85], [-1.5, 0.68], [-1.47, 0.42], [-1.22, 0.24], [-0.93, 0.27]].map(([x, k]) => [x * r, k * alto, 0]), 0.1 * r, LIVIANO ? 6 : 10, 24), [0, 0, 0], [0, 0, 0], [1, 1, 1.35]]] : [])]);
/** material: el del recipiente. liq: { mat, nivel(altura) }. No tiene transparencia: el líquido se ve desde arriba */
export function taza(tl, { forma = 'loza', r = 1.2, alto = 2.4, x = 0, y = 0, z = 0, padre = tl.raiz, material, color = '#8CC4F0', opacidad = 0.4, asa } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), cuerpo = pieza(comun(tl, `taza|${forma}|${r}|${alto}|${asa}`, () => geoTaza(forma, r, alto, asa)), material, g);
  return { g, cuerpo, liq: liquido(tl, PERFIL_TAZA[forma](r, alto), { padre: g, color, opacidad }) };
}

/* ---------- gotas: gotero, bureta y su soporte. El origen queda en la punta ---------- */
export const geoGota = () => torno([[0, -1], [0.42, -0.9], [0.78, -0.62], [0.96, -0.2], [0.94, 0.16], [0.72, 0.56], [0.42, 0.96], [0.18, 1.36], [0, 1.6]], LIVIANO ? 12 : 20);
/** Gota que cuelga de la punta, crece y cae. poner(k, y0, y1): k de 0 a 1; hasta 0,35 cuelga y crece, después cae acelerando */
export function gota(tl, r = 0.16, { x = 0, z = 0, color = '#8CC4F0', padre = tl.raiz } = {}) {
  const mat = tl.guardar(new THREE.MeshStandardMaterial({ color, roughness: 0.08, transparent: true, opacity: 0.92 }));
  const o = pieza(comun(tl, 'gota', geoGota), mat, padre, x, 0, z, ORDEN_DENTRO); o.visible = false;
  return { malla: o, mat, poner(k, y0, y1) { const c = Math.min(1, k / 0.35), f = Math.max(0, (k - 0.35) / 0.65); o.visible = k > 0 && k < 1; o.scale.setScalar(Math.max(0.001, r * (0.25 + 0.75 * c))); o.position.y = y0 - r * (0.4 + c) + (y1 - y0) * f * f; } };
}
export const PERFIL_GOTERO = [[0, 0.02], [0.035, 0], [0.06, 0.04], [0.075, 0.45], [0.16, 0.72], [0.19, 0.85], [0.19, 1.7], [0.15, 1.7], [0.15, 0.86], [0.04, 0.5], [0, 0.46]];
export const geoPera = () => torno([[0.2, 1.6], [0.25, 1.62], [0.25, 1.78], [0.21, 1.84], [0.3, 2.0], [0.34, 2.24], [0.31, 2.5], [0.2, 2.7], [0, 2.78]]);
/** Gotero de vidrio con su pera de goma: mide 2,8 a escala 1 */
export function gotero(tl, { x = 0, y = 0, z = 0, escala = 1, color = '#8CC4F0', opacidad = 0.4, goma = '#3E4A5E', padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }); g.scale.setScalar(escala);
  const liq = liquido(tl, PERFIL_GOTERO, { padre: g, color, opacidad }); liq.nivel(1.35);
  pieza(comun(tl, 'gotero', () => torno(PERFIL_GOTERO)), vidrioDe(tl), g, 0, 0, 0, 3);
  pieza(comun(tl, 'pera', geoPera), comun(tl, 'pera|' + goma, () => new THREE.MeshStandardMaterial({ color: goma, roughness: 0.7 })), g);
  return { g, liq };
}
export const perfilBureta = (r, alto) => [[0, 0.02], [r * 0.18, 0], [r * 0.32, 0.03], [r * 0.4, 0.5], [r * 0.4, 0.86], [r * 0.9, 1.06], [r, 1.2], [r, alto - 0.05], [r * 1.12, alto], [r * 0.9, alto + 0.01], [r * 0.82, alto - 0.06], [r * 0.82, 1.21], [r * 0.7, 1.1], [r * 0.2, 0.9], [0, 0.86]];
/** Bureta: tubo graduado (rayas, sin números), llave y punta. liq.nivel(h): altura del líquido desde la punta · girar(k): 0 cerrada, 1 abierta */
export function bureta(tl, { x = 0, y = 0, z = 0, r = 0.24, alto = 3, color = '#8CC4F0', opacidad = 0.4, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), perfil = perfilBureta(r, alto), liq = liquido(tl, perfil, { padre: g, color, opacidad }); liq.nivel(alto * 0.86);
  pieza(comun(tl, `bureta|${r}|${alto}`, () => torno(perfil)), vidrioDe(tl), g, 0, 0, 0, 3);
  sinToque(pieza(comun(tl, `rayasBureta|${r}|${alto}`, () => geoRayas(r * 1.03, Array.from({ length: Math.floor((alto - 1.6) / 0.11) }, (_, i) => 1.4 + i * 0.11), { desde: -0.55, grueso: 0.018, largo: 0.55 })), matRaya(tl), g, 0, 0, 0, 3.5));
  // la llave: un macho cruzado con su manija; cerrada, la manija queda atravesada
  const llave = new THREE.Group(); llave.position.set(0, 0.68, 0); g.add(llave);
  pieza(comun(tl, 'llave|' + r, () => { const c = new THREE.CylinderGeometry(r * 0.42, r * 0.5, r * 2.4, 14); return juntar([[c, [0, 0, 0], [Math.PI / 2, 0, 0]], [cajita(r * 2.6, r * 0.5, r * 0.4), [0, 0, r * 1.35]]]); }), comun(tl, 'llave', () => new THREE.MeshStandardMaterial({ color: '#E9EDF3', roughness: 0.45 })), llave);
  return { g, liq, girar(k) { llave.rotation.z = (Math.PI / 2) * k; } };
}
/** Soporte universal: pie, varilla y pinzas. pinzas: [[altura, largo del brazo]] hacia −x (o +x con lado: 1). El origen, en el mesón bajo la varilla */
export function geoSoporte(alto, pinzas = [], { lado = -1, r = 0.05, pie = [1.5, 1] } = {}) {
  const piezas = [[cajita(pie[0], 0.13, pie[1], 0.05), [lado * pie[0] * 0.25, 0.065, 0]], [new THREE.CylinderGeometry(r, r, alto, 12), [0, alto / 2, 0]]];
  for (const [y, largo, boca = 0.24] of pinzas) piezas.push(
    [cajita(0.24, 0.24, 0.24, 0.05), [0, y, 0]], [new THREE.CylinderGeometry(r * 0.75, r * 0.75, largo - boca, 10), [lado * (largo - boca) / 2, y, 0], [0, 0, Math.PI / 2]],
    [new THREE.TorusGeometry(boca * 1.08, 0.045, 8, 20, Math.PI * 1.5), [lado * largo, y, 0], [Math.PI / 2, 0, lado < 0 ? Math.PI * 0.25 : Math.PI * 1.25]]);
  return juntar(piezas);
}
export const soporte = (tl, alto, pinzas, { x = 0, y = 0, z = 0, padre = tl.raiz, ...op } = {}) => sinToque(pieza(tl.guardar(geoSoporte(alto, pinzas, op)), matMetal(tl), padre, x, y, z));

/* ---------- embudo con su papel filtro plegado ---------- */
export const perfilEmbudo = (r, alto, vastago) => { const v = r * 0.14, g = r * 0.05; return [[v * 0.55, 0], [v, 0], [v, vastago], [r, vastago + alto - 0.02], [r * 1.05, vastago + alto], [r * 0.99, vastago + alto + 0.01], [r - g, vastago + alto - 0.03], [v * 0.6, vastago + g], [v * 0.55, 0.01]]; };
// el papel queda más bajo que el borde del embudo, como se trabaja en el laboratorio: si asoma, el líquido se pasa por fuera
export function geoPapelFiltro(r, alto, pliegues = 16) {
  const N = pliegues * 2, pos = [0, 0, 0], idx = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, R = r * (i % 2 ? 0.84 : 0.97); pos.push(Math.sin(a) * R, alto + (i % 2 ? -0.02 : 0.02) * alto, Math.cos(a) * R); idx.push(0, 1 + i, 1 + (i + 1) % N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const plano = g.toNonIndexed(); g.dispose(); plano.computeVertexNormals(); // cada pliegue con su cara plana
  return plano;
}
/** El origen queda en la punta del vástago. papel: hasta dónde llega respecto del embudo */
export function embudo(tl, { x = 0, y = 0, z = 0, r = 0.8, alto = 0.75, vastago = 0.55, papel = 0.84, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre });
  const filtro = papel ? pieza(tl.guardar(geoPapelFiltro(r * papel, alto * papel)), comun(tl, 'papel', () => new THREE.MeshStandardMaterial({ color: '#FBFAF5', roughness: 0.95, side: THREE.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false })), g, 0, vastago + 0.03, 0, 2) : null;
  pieza(tl.guardar(torno(perfilEmbudo(r, alto, vastago))), vidrioDe(tl), g, 0, 0, 0, 4);
  return { g, papel: filtro, boca: vastago + alto };
}

/* ---------- fuego: llama en capas, mechero y trípode ---------- */
// Llama con los bordes transparentes (se ve bien sobre fondo claro u oscuro, desde cualquier ángulo) y la punta que ondea
// uFilo: cuán suave es el borde y desde qué altura se desvanece la punta
export function matLlama(color, opacidad) {
  const uColor = { value: new THREE.Color(color) };
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor, uBrillo: { value: uColor.value }, uCore: { value: new THREE.Color('#FFF6D8') }, uOp: { value: opacidad }, uT: { value: 0 }, uMezcla: { value: 0.35 }, uFilo: { value: new THREE.Vector2(1.3, 0.45) } },
    vertexShader: `uniform float uT; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 p = position; float y = p.y;
        p.x += (sin(uT*9.0 + y*7.0)*0.05 + sin(uT*15.0 + y*13.0)*0.025) * y;
        p.z += sin(uT*7.0 + y*6.0)*0.04*y;
        vY = y; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uBrillo; uniform vec3 uCore; uniform float uOp; uniform float uMezcla; uniform vec2 uFilo; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(f, uFilo.x) * smoothstep(1.0, uFilo.y, vY) * smoothstep(0.0, 0.05, vY);
        vec3 c = mix(mix(uColor, uBrillo, 0.5), uCore, pow(f, 4.0) * uMezcla);
        gl_FragColor = vec4(c, a * uOp);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  m.color = uColor.value; // el color de la capa se lee y se cambia como en cualquier material
  return m;
}
export const geoLlama = (seg = SEG) => torno(new THREE.SplineCurve([[0, 0], [0.32, 0.05], [0.44, 0.18], [0.45, 0.34], [0.38, 0.52], [0.26, 0.7], [0.12, 0.88], [0, 1]].map(([x, y]) => V2(x, y))).getPoints(LIVIANO ? 10 : 12).map((p) => [Math.max(0, p.x), p.y]), seg);
const BLANCO = new THREE.Color('#FFFFFF');
/** Llama de tres capas: envoltura (el color más oscuro), punta y cono interior (el más claro). La base va en el origen; a escala 1 mide
 *  1,45 de alto. color([tres]) la cambia; vivir(reloj, fuerza 0–1) la mueve; apagada (fuerza 0) no se dibuja */
export function fuegoEnCapas(tl, colores, { x = 0, y = 0, z = 0, escala = 1, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), geo = comun(tl, 'llama', () => geoLlama(LIVIANO ? 14 : 15)), hsl = {};
  const mats = colores.map((c) => { const m = tl.guardar(matLlama(c, 0.9)); m.emissive = new THREE.Color(c); m.uniforms.uBrillo.value = m.emissive; m.uniforms.uFilo.value.set(0.75, 0.78); return m; });
  const claro = (c) => { new THREE.Color(c).getHSL(hsl); return hsl.l; };
  // la capa de cada color sale de cuán claro es, no del orden en que viene
  const orden = colores.map((c, i) => [claro(c), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const CAPAS = [[1, 1.55, 0.78], [0.72, 1.12, 0.85], [0.42, 0.62, 0.95]]; // ancho, alto y opacidad
  const capas = orden.map((i, k) => { const [w, h, op] = CAPAS[Math.min(k, 2)], o = pieza(geo, mats[i], g, 0, -0.1, 0, 5 + k); o.scale.set(w, h, w); mats[i].uniforms.uOp.value = op; mats[i].uniforms.uMezcla.value = 0.25 + 0.2 * k; return { o, h }; });
  const fase = x * 3.1 + z * 1.7; // dos llamas vecinas no se mueven a la vez
  return {
    g, mats,
    color(nuevos) { mats.forEach((m, i) => { m.color.set(nuevos[i]); m.emissive.set(nuevos[i]); }); },
    vivir(reloj, fuerza = 1) {
      g.visible = fuerza > 0.02;
      g.scale.setScalar(escala * Math.max(0.001, fuerza));
      mats.forEach((m) => { m.uniforms.uT.value = reloj + fase; m.uniforms.uCore.value.copy(m.color).lerp(BLANCO, 0.6); });
      capas.forEach(({ o, h }, k) => { o.scale.y = h * (1 + 0.07 * Math.sin((reloj + fase) * 9 + k * 2)); });
    },
  };
}
// Mechero Bunsen. Medidas a escala 1: pie de 1,2 de radio y boca a 2,7. El collar tiene dos ventanas: por ahí entra el aire
export const BOCA_MECHERO = 2.7;
export const geoMechero = () => juntar([
  [torno([[0, 0], [1.14, 0], [1.2, 0.06], [1.2, 0.16], [1.08, 0.26], [0.5, 0.36], [0.4, 0.46], [0.4, 0.58], [0.27, 0.64], [0.27, 2.56], [0.31, 2.6], [0.31, 2.68], [0.28, 2.7], [0.2, 2.7], [0.2, 2.2], [0, 2.2]], lados(0.3))],
  [new THREE.CylinderGeometry(0.1, 0.12, 0.5, 12), [-0.6, 0.48, 0], [0, 0, Math.PI / 2]], // por donde llega el gas
  [new THREE.CylinderGeometry(0.15, 0.15, 0.12, 12), [-0.52, 0.48, 0], [0, 0, Math.PI / 2]],
]);
const VENTANA = 0.95; // ancho de cada ventana del collar, en radianes
export const geoCollar = () => { const p = [[0.28, 0], [0.36, 0.02], [0.38, 0.06], [0.38, 0.32], [0.36, 0.36], [0.28, 0.38]].map(([r, y]) => V2(r, y)), L = Math.PI - VENTANA; return juntar([0, Math.PI].map((a) => [new THREE.LatheGeometry(p, Math.ceil(SEG * 0.35), a + VENTANA / 2, L)])
  .concat([[torno([[0.28, -0.06], [0.4, -0.06], [0.4, 0.02], [0.28, 0.02]], lados(0.3))], [torno([[0.28, 0.36], [0.4, 0.36], [0.4, 0.44], [0.28, 0.44]], lados(0.3))]])); };
/** aire(k): 1, ventanas abiertas; 0, tapadas por el collar. manguera: puntos desde la entrada del gas (en las medidas del mechero) */
export function mechero(tl, { x = 0, y = 0, z = 0, escala = 1, padre = tl.raiz, manguera = [[-0.85, 0.48, 0], [-1.35, 0.42, -0.1], [-1.85, 0.12, -0.45], [-2.5, 0.09, -0.75], [-3.3, 0.09, -1.35]] } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }); g.scale.setScalar(escala);
  pieza(comun(tl, 'mechero', geoMechero), matMetal(tl), g);
  // los dos hoyos del tubo, oscuros: se ven por las ventanas del collar
  const hoyo = pieza(comun(tl, 'hoyoMechero', () => juntar([0, Math.PI].map((a) => [new THREE.CylinderGeometry(0.276, 0.276, 0.24, 8, 1, true, a - 0.42, 0.84)]))), comun(tl, 'hoyoOscuro', () => new THREE.MeshStandardMaterial({ color: '#1B1F28', roughness: 0.9 })), g, 0, 0.93, 0);
  const collar = pieza(comun(tl, 'collar', geoCollar), matMetal(tl, 'metal', '#C8803C'), g, 0, 0.74, 0);
  if (manguera) pieza(tl.guardar(manga(manguera, 0.11)), comun(tl, 'manguera', () => new THREE.MeshStandardMaterial({ color: '#B8673A', roughness: 0.75 })), g);
  sinToque(g);
  return { g, hoyo, boca: y + BOCA_MECHERO * escala, aire(k) { collar.rotation.y = (1 - k) * (Math.PI / 2); } };
}
// trípode: aro, tres patas que se abren y, encima, la rejilla de alambre con su disco de cerámica. alto: donde se apoya el vaso
export function geoTripode(r, alto, { rejilla = true } = {}) {
  const t = 0.055, ya = alto - (rejilla ? 0.06 : 0), piezas = [[new THREE.TorusGeometry(r, t, 8, LIVIANO ? 20 : 32), [0, ya - t, 0], [Math.PI / 2, 0, 0]]];
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 6 + (i * Math.PI * 2) / 3, abre = r * 0.28, L = Math.hypot(abre, ya - t), c = new THREE.CylinderGeometry(t * 0.95, t * 0.95, L, 10);
    c.rotateZ(Math.atan2(abre, ya - t)); c.rotateY(-a); piezas.push([c, [Math.cos(a) * (r + abre / 2), (ya - t) / 2, Math.sin(a) * (r + abre / 2)]]);
  }
  if (rejilla) { const w = r * 2.3, n = 9; for (let i = 0; i < n; i++) { const q = -w / 2 + (w * i) / (n - 1); piezas.push([new THREE.BoxGeometry(w, 0.022, 0.022), [0, ya + 0.02, q]], [new THREE.BoxGeometry(0.022, 0.022, w), [q, ya + 0.03, 0]]); } }
  return juntar(piezas);
}
export function tripode(tl, { x = 0, y = 0, z = 0, r = 1.1, alto = 3, rejilla = true, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre });
  pieza(tl.guardar(geoTripode(r, alto, { rejilla })), matMetal(tl, 'metal', '#717B8C'), g);
  if (rejilla) pieza(tl.guardar(torno([[0, 0], [r * 0.72, 0], [r * 0.74, 0.02], [r * 0.72, 0.045], [0, 0.045]])), comun(tl, 'ceramica', () => new THREE.MeshStandardMaterial({ color: '#E9E6DF', roughness: 0.95 })), g, 0, alto - 0.04, 0);
  sinToque(g);
  return { g, arriba: y + alto };
}

/* ---------- medir y mirar: balanza, termómetro, ampolleta y lupa ---------- */
// Balanza electrónica. El plato queda siempre en y = alto + 0,12 (se apoya ahí lo que se pesa); el reborde va por fuera de su radio
export const geoCuerpoBalanza = (ancho, alto, hondo) => juntar([[new RoundedBoxGeometry(ancho, alto - 0.08, hondo, 2, Math.min(0.12, alto * 0.18)), [0, 0.08 + (alto - 0.08) / 2, 0]]]);
export function geoAjustesBalanza(ancho, alto, hondo) { // patas regulables, marco del visor y los dos botones
  const zf = hondo / 2, v = Math.min(ancho * 0.7, ancho - 1.1), h = (alto - 0.08) * 0.72, y = 0.08 + (alto - 0.08) / 2, r = Math.min(0.12, alto * 0.16), piezas = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) piezas.push([new THREE.CylinderGeometry(0.13, 0.16, 0.1, 12), [sx * (ancho / 2 - 0.3), 0.05, sz * (hondo / 2 - 0.3)]]);
  for (const sy of [-1, 1]) piezas.push([new THREE.BoxGeometry(v, 0.045, 0.05), [0, y + (sy * h) / 2, zf + 0.015]]);
  for (const sx of [-1, 1]) piezas.push([new THREE.BoxGeometry(0.045, h, 0.05), [(sx * v) / 2, y, zf + 0.015]], [new THREE.CylinderGeometry(r * 0.85, r, 0.08, 16), [sx * (v / 2 + (ancho / 2 - v / 2) * 0.5), y, zf + 0.03], [Math.PI / 2, 0, 0]]);
  return juntar(piezas);
}
export const geoPlato = (r, y, cuadrado = null) => (cuadrado
  ? juntar([[new THREE.CylinderGeometry(0.4, 0.55, 0.1, 20), [0, y + 0.01, 0]], [cajita(...cuadrado, 0.05), [0, y + 0.03 + cuadrado[1] / 2, 0]]])
  : juntar([[new THREE.CylinderGeometry(r * 0.35, r * 0.42, 0.12, 20), [0, y, 0]], [torno([[0, y + 0.03], [r * 0.96, y + 0.03], [r + 0.05, y + 0.06], [r + 0.08, y + 0.13], [r + 0.06, y + 0.16], [r + 0.02, y + 0.14], [r, y + 0.12], [0, y + 0.12]])]]));
/** tono: el del cuerpo · cuadrado: [ancho, alto, hondo] para un plato rectangular. Devuelve el material del plato: la escena lo enciende o lo tiñe */
export function balanzaDigital(tl, { x = 0, y = 0, z = 0, ancho = 3.6, alto = 0.7, hondo = 2.2, plato: rp = 1.45, cuadrado = null, tono = '#3A4558', padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), medida = `${ancho}|${alto}|${hondo}`;
  pieza(comun(tl, 'cuerpoBalanza|' + medida, () => geoCuerpoBalanza(ancho, alto, hondo)), comun(tl, 'cuerpoBalanza|' + tono, () => new THREE.MeshStandardMaterial({ color: tono, roughness: 0.5 })), g);
  pieza(comun(tl, 'ajustesBalanza|' + medida, () => geoAjustesBalanza(ancho, alto, hondo)), comun(tl, 'ajustesBalanza', () => new THREE.MeshStandardMaterial({ color: '#8C99AE', roughness: 0.5 })), g);
  const plato = tl.guardar(new THREE.MeshStandardMaterial({ ...acabado('metal', '#D5D9DE'), metalness: 0.7, roughness: 0.3 }));
  pieza(comun(tl, `plato|${rp}|${alto}|${cuadrado}`, () => geoPlato(rp, alto, cuadrado)), plato, g);
  return { g, plato, arriba: y + alto + (cuadrado ? 0.03 + cuadrado[1] : 0.12) };
}
// Termómetro de vidrio: bulbo abajo, tubo delgado y columna de alcohol teñido. El origen queda en la punta del bulbo; rayas sin números
// balanza de brazos: viga más gruesa al centro, platillo con reborde y sus tres hilos (cuelgan de y = alto; el platillo, en y = 0)
export function geoViga(largo, alto, fondo) {
  const X = largo / 2, a = alto / 2, s = new THREE.Shape([[-X, -a * 0.45], [0, -a], [X, -a * 0.45], [X, a * 0.45], [0, a], [-X, a * 0.45]].map(([x, y]) => V2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: false }); g.translate(0, 0, -fondo / 2); return g;
}
export const geoPlatillo = (r) => torno([[0, 0], [r * 0.5, 0.01], [r * 0.86, r * 0.05], [r, r * 0.12], [r * 1.03, r * 0.135], [r * 0.98, r * 0.15], [r * 0.83, r * 0.085], [r * 0.48, r * 0.045], [0, r * 0.035]]);
export const geoHilos = (r, alto, grueso = 0.022) => juntar([0, 1, 2].map((i) => {
  const a = Math.PI / 2 + (i / 3) * Math.PI * 2, A = new THREE.Vector3(Math.cos(a) * r, r * 0.13, Math.sin(a) * r), d = new THREE.Vector3(0, alto, 0).sub(A), c = new THREE.CylinderGeometry(grueso, grueso, d.length(), 6);
  c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return [c, A.addScaledVector(d, 0.5).toArray()];
}));

export const geoTermometro = (r, alto) => torno([...arcoTubo(r * 1.5, r), [r, alto - r * 0.8], [r * 0.7, alto - r * 0.25], [0, alto]], LIVIANO ? 14 : 20);
const arcoTubo = (R, r) => Array.from({ length: 8 }, (_, i) => { const t = (i / 7) * (Math.PI - Math.asin(Math.min(1, r / R))); return [i ? R * Math.sin(t) : 0, R * (1 - Math.cos(t))]; });
/** poner(k): columna de 0 (en el bulbo) a 1 (arriba) */
// marcas: a qué altura de la columna va cada raya (0 a 1); sin marcas, 16 parejas
export function termometro(tl, { x = 0, y = 0, z = 0, r = 0.13, alto = 3, color = '#C23B34', marcas = null, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), base = r * 2.6, largo = alto - base - r * 2.2;
  const m = comun(tl, 'alcohol|' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  pieza(comun(tl, 'bulbo|' + r, () => torno([[0, r * 0.25], [r * 0.8, r * 0.5], [r * 1.22, r * 1.1], [r * 1.22, r * 1.8], [r * 0.8, r * 2.4], [r * 0.42, r * 2.7], [0, r * 2.7]], 16)), m, g);
  const columna = pieza(comun(tl, 'columna|' + r, () => { const c = new THREE.CylinderGeometry(r * 0.42, r * 0.42, 1, 10); c.translate(0, 0.5, 0); return c; }), m, g, 0, base, 0);
  const vid = new THREE.Mesh(comun(tl, `termometro|${r}|${alto}`, () => geoTermometro(r, alto)), vidrioDe(tl)); vid.renderOrder = 4; g.add(vid);
  sinToque(pieza(comun(tl, `rayasTermometro|${r}|${alto}|${marcas}`, () => geoRayas(r * 1.05, marcas ? marcas.map((k) => base + largo * k) : Array.from({ length: 16 }, (_, i) => base + (largo * (i + 1)) / 17), { desde: 0.25, grueso: Math.max(0.012, r * 0.09), largo: 0.75 })), matRaya(tl), g, 0, 0, 0, 4.5));
  const poner = (k) => { columna.scale.y = Math.max(0.01, largo * Math.min(1, Math.max(0, k))); };
  poner(0.3);
  return { g, poner, mat: m, base, largo };
}
// Ampolleta de filamento: rosca, vidrio en forma de pera y el alambre. Mide 1,57 de alto a escala 1. Solo brilla cuando se lo piden
export const geoAmpolleta = () => torno([[0.21, 0.46], [0.22, 0.56], [0.3, 0.68], [0.45, 0.82], [0.56, 0.96], [0.6, 1.1], [0.57, 1.27], [0.46, 1.43], [0.27, 1.54], [0, 1.57]], LIVIANO ? 18 : 28);
export const geoRosca = () => { const p = [[0, -0.02], [0.1, -0.02], [0.13, 0.04], [0.23, 0.08]]; for (let i = 0; i < 5; i++) p.push([0.24, 0.1 + i * 0.075], [0.275, 0.125 + i * 0.075], [0.24, 0.155 + i * 0.075]); return torno([...p, [0.25, 0.52], [0.2, 0.52]], LIVIANO ? 14 : 20); };
export const geoFilamento = () => { const espiral = []; for (let i = 0; i <= 28; i++) { const t = i / 28; espiral.push([-0.2 + 0.4 * t, 1.08 + 0.05 * Math.sin(t * Math.PI * 14), 0.05 * Math.cos(t * Math.PI * 14)]); } return juntar([[manga(espiral, 0.018, 5, 84)], ...[-1, 1].map((s) => [manga([[s * 0.06, 0.48, 0], [s * 0.09, 0.75, 0], [s * 0.2, 1.08, 0.05]], 0.016, 5, 8)])]); };
const APAGADA = { vidrio: new THREE.Color('#DCE6F2'), alambre: new THREE.Color('#6A7486') }, PRENDIDA = { vidrio: new THREE.Color('#FFEFB0'), alambre: new THREE.Color('#FFF3C8') };
/** encender(k): 0, apagada y sin reflejo de color; 1, a plena luz. luz: material del vidrio */
export function ampolleta(tl, { x = 0, y = 0, z = 0, escala = 1, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }); g.scale.setScalar(escala);
  const luz = tl.guardar(new THREE.MeshStandardMaterial({ color: '#DCE6F2', emissive: '#FFC21A', emissiveIntensity: 0, transparent: true, opacity: 0.32, roughness: 0.08, depthWrite: false }));
  const alambre = tl.guardar(new THREE.MeshStandardMaterial({ color: '#6A7486', emissive: '#FFB000', emissiveIntensity: 0, roughness: 0.5 }));
  pieza(comun(tl, 'rosca', geoRosca), matMetal(tl, 'metal', '#A9B1BE'), g);
  pieza(comun(tl, 'filamento', geoFilamento), alambre, g);
  const vid = pieza(comun(tl, 'ampolleta', geoAmpolleta), luz, g, 0, 0, 0, 3);
  return { g, luz, vidrio: vid, alambre, encender(k) {
    k = Math.min(1, Math.max(0, k)); luz.emissiveIntensity = 1.3 * k; luz.opacity = 0.32 + 0.5 * k; luz.color.copy(APAGADA.vidrio).lerp(PRENDIDA.vidrio, k);
    alambre.emissiveIntensity = 2.4 * k; alambre.color.copy(APAGADA.alambre).lerp(PRENDIDA.alambre, k);
  } };
}
// Lupa de mano, mirando hacia +z: aro con bisel, casquillo y mango. angulo: hacia dónde sale el mango (en radianes, desde la derecha)
export const geoAroLupa = (r) => { const t = r * 0.09, g = torno([[r - t * 0.2, -t], [r + t * 0.9, -t], [r + t * 1.2, -t * 0.5], [r + t * 1.2, t * 0.5], [r + t * 0.9, t], [r - t * 0.2, t], [r - t * 0.2, -t]]); g.rotateX(Math.PI / 2); return g; };
export const geoMangoLupa = (r, largo) => torno([[0, 0], [r * 0.09, 0], [r * 0.13, largo * 0.08], [r * 0.12, largo * 0.5], [r * 0.16, largo * 0.85], [r * 0.13, largo * 0.97], [0, largo]], 16);
export function lupa(tl, { x = 0, y = 0, z = 0, r = 1, largo = r * 1.5, angulo = -Math.PI / 4, tono = '#3A4558', disco = null, padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), metal = matMetal(tl, 'metal', '#8A93A3');
  pieza(tl.guardar(geoAroLupa(r)), metal, g);
  const c = new THREE.Group(); c.rotation.z = angulo - Math.PI / 2; g.add(c);
  const cas = tl.guardar(new THREE.CylinderGeometry(r * 0.1, r * 0.1, r * 0.3, 14)); pieza(cas, metal, c, 0, r * 1.2, 0);
  pieza(tl.guardar(geoMangoLupa(r, largo)), comun(tl, 'mango|' + tono, () => new THREE.MeshStandardMaterial({ color: tono, roughness: 0.55 })), c, 0, r * 1.3, 0);
  // el vidrio, o un fondo opaco donde la escena dibuja lo que se ve ampliado
  const d = pieza(tl.guardar(new THREE.CircleGeometry(r, LIVIANO ? 28 : 48)), tl.guardar(disco ? new THREE.MeshStandardMaterial({ color: disco, roughness: 0.7 }) : new THREE.MeshStandardMaterial({ color: '#DDEBF8', roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false })), g, 0, 0, disco ? -r * 0.06 : 0, disco ? 0 : 4);
  return { g, disco: d };
}

/* ---------- muchas piezas iguales en una sola malla ---------- */
const _pc = new THREE.Vector3(), _qc = new THREE.Quaternion(), _sc = new THREE.Vector3(), _mc = new THREE.Matrix4(), NADA = new THREE.Matrix4().makeScale(0, 0, 0);
/** n copias de una forma. guardar: lo que se suelta al salir. Las que no se ven miden cero */
export function copias(guardar, geo, material, n, padre) {
  const m = new THREE.InstancedMesh(guardar(geo), material, n), A = m.instanceMatrix.array;
  guardar(m); m.frustumCulled = false; m.raycast = () => {}; for (let i = 0; i < n; i++) m.setMatrixAt(i, NADA); padre.add(m);
  let cambio = false;
  // de cerca (nitidez.js): solo las pocas copias que se ven grandes llevan la forma con más caras, en otra malla que va justo encima
  let fina = null, cuales = [];
  const copiarCerca = () => {
    const B = fina.instanceMatrix.array; cuales.forEach((i, k) => B.set(A.subarray(16 * i, 16 * i + 16), 16 * k));
    fina.count = cuales.length; fina.visible = cuales.length > 0; fina.material = m.material; fina.renderOrder = m.renderOrder; fina.instanceMatrix.needsUpdate = true;
  };
  m.userData.cerca = {
    tope: Math.floor(n / 2), // si son más, conviene afinarlas todas
    get lista() { return cuales; }, get forma() { return cuales.length ? fina.geometry : null; },
    poner(lista, geo) {
      if (!lista.length && !cuales.length) return;
      if (fina && fina.geometry === geo && fina.material === m.material && lista.length === cuales.length && lista.every((i, k) => i === cuales[k])) return; // ya está así: reescribirlo despertaba el dibujo en reposo
      if (!fina) { fina = guardar(new THREE.InstancedMesh(geo, m.material, this.tope)); fina.frustumCulled = false; fina.raycast = () => {}; fina.receiveShadow = m.receiveShadow; fina.userData.cercana = true; m.add(fina); }
      cuales = lista; if (lista.length) fina.geometry = geo; copiarCerca();
    },
  };
  const lugar = (i, M) => { const j = i * 16; for (let k = 0; k < 16; k++) { const v = Math.fround(M.elements[k]); if (A[j + k] !== v) { A[j + k] = v; cambio = true; } } };
  // solo se avisa a la tarjeta de video si algo se movió: así la app puede descansar. usadas: cuántas hay que dibujar
  const listo = (usadas) => { if (m.count !== usadas) { m.count = usadas; cambio = true; } m.visible = usadas > 0; if (cambio) { m.instanceMatrix.needsUpdate = true; if (cuales.length) copiarCerca(); } cambio = false; };
  return {
    malla: m,
    /** Cada copia sigue a un objeto (su lugar, su giro y si se ve) */
    seguir(objetos) {
      let u = 0;
      objetos.forEach((o, i) => { if (o.visible) { u = i + 1; lugar(i, _mc.compose(o.position, o.quaternion, o.scale)); } else lugar(i, NADA); });
      listo(u);
    },
    /** poner(f): f(i) → [x, y, z, tamaño] o null. alto: cuánto se estira (una gota) · giro: uno para todas, o giro(i) */
    poner(f, alto = 1, giro = _qc) {
      let u = 0;
      for (let i = 0; i < n; i++) { const v = f(i); if (v) { u = i + 1; const r = Math.max(0.001, v[3]); lugar(i, _mc.compose(_pc.set(v[0], v[1], v[2]), typeof giro === 'function' ? giro(i) : giro, _sc.set(r, r * alto, r))); } else lugar(i, NADA); }
      listo(u);
    },
  };
}
/** Bolitas en una sola malla. bolas: un objeto por bolita con su lugar, su tamaño y si se ve; poner(f) los mueve a todos.
 *  Se pintan después del líquido y antes del vidrio de adelante */
export function bolitasSueltas(tl, n, material, padre = tl.raiz) {
  const c = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10), material, n, padre);
  c.malla.renderOrder = ORDEN_DENTRO;
  const bolas = Array.from({ length: n }, () => { const o = new THREE.Object3D(); o.scale.setScalar(0.1); return o; });
  return {
    bolas, malla: c.malla, seguir: () => c.seguir(bolas),
    poner(f) { bolas.forEach((b, i) => { const v = f(i); b.visible = !!v; if (v) { b.position.set(v[0], v[1], v[2]); b.scale.setScalar(Math.max(0.001, v[3])); } }); c.seguir(bolas); },
  };
}

/* ---------- cables, tubos doblados y lo que corre por ellos ---------- */
/** Camino por esos puntos con las esquinas redondeadas (r). Lo que corre por el cable usa el mismo camino */
export function codos(puntos, r = 0.3) {
  const P = puntos.map((p) => new THREE.Vector3(...p)), c = new THREE.CurvePath(), n = P.length; let a = P[0];
  for (let i = 1; i < n; i++) {
    if (i === n - 1) { c.add(new THREE.LineCurve3(a, P[i])); break; }
    const k = Math.min(r, P[i].distanceTo(P[i - 1]) * 0.49, P[i].distanceTo(P[i + 1]) * 0.49), e = P[i].clone().lerp(P[i - 1], k / P[i].distanceTo(P[i - 1])), s = P[i].clone().lerp(P[i + 1], k / P[i].distanceTo(P[i + 1]));
    c.add(new THREE.LineCurve3(a, e)); c.add(new THREE.QuadraticBezierCurve3(e, P[i], s)); a = s;
  }
  return c;
}
/** Tubo a lo largo de un camino de codos() */
export const geoAlambre = (camino, r = 0.06, n = LIVIANO ? 5 : 8, paso = LIVIANO ? 0.22 : 0.12) => new THREE.TubeGeometry(camino, Math.max(4, Math.round(camino.getLength() / paso)), r, n, false);
/** Pinza de cocodrilo, con su goma. Muerde hacia abajo: la punta queda en el origen */
export const geoPinza = (e = 1) => juntar([-1, 1].flatMap((s) => [[cajita(0.07 * e, 0.42 * e, 0.16 * e, 0.02 * e), [s * 0.055 * e, 0.17 * e, 0], [0, 0, s * 0.16]], [cajita(0.1 * e, 0.3 * e, 0.2 * e, 0.035 * e), [s * 0.07 * e, 0.48 * e, 0], [0, 0, -s * 0.2]]]));
/** Columna torneada con su pie redondo, para sostener un aparato a la altura que haga falta. El origen, en el mesón */
export const geoPoste = (alto, { r = 0.085, pie = 0.5 } = {}) => torno([[0, 0], [pie * 0.94, 0], [pie, 0.03], [pie, 0.08], [pie * 0.9, 0.13], [pie * 0.36, 0.18], [r * 1.5, 0.28], [r, 0.42], [r, alto - 0.16], [r * 1.7, alto - 0.13], [r * 1.7, alto], [0, alto]], LIVIANO ? 14 : 22);
/** n bolitas repartidas por un camino, en una sola malla. corre: cuánto van al lado del camino. poner(fase, cuántas se ven) */
export function fila(tl, camino, n, material, { r = 0.12, padre = tl.raiz, orden = 0, corre = [0, 0, 0] } = {}) {
  const N = 220, P = camino.getSpacedPoints(N), c = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10), material, n, padre), p = new THREE.Vector3(); c.malla.renderOrder = orden;
  return { malla: c.malla, poner(fase, ven = n) { c.poner((i) => { if (i >= ven) return null; const u = ((((fase + i / n) % 1) + 1) % 1) * N, j = Math.min(N - 1, Math.floor(u)); p.lerpVectors(P[j], P[j + 1], u - j); return [p.x + corre[0], p.y + corre[1], p.z + corre[2], r]; }); } };
}

/* ---------- medidor de aguja ---------- */
/** Voltímetro de carátula: solo rayas, sin números. { g, poner(k) }: k de 0 (a la izquierda) a 1. Origen al centro */
export function medidorAguja(tl, { ancho = 2, alto = 1.5, x = 0, y = 0, z = 0, padre = tl.raiz, tono = '#4C586C', marcas = 20 } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), R = Math.min(ancho * 0.42, alto * 0.62), py = -alto * 0.2, h = 0.34, raya = tl.guardar(new THREE.MeshStandardMaterial({ color: '#33405A', roughness: 0.7 })), L = [];
  pieza(tl.guardar(juntar([[cajita(ancho, alto, h, 0.1)], [cajita(ancho * 0.2, 0.09, 0.16, 0.04), [0, alto / 2 + 0.03, 0]], ...[-1, 1].map((s) => [new THREE.CylinderGeometry(0.075, 0.09, 0.14, 14).rotateZ(-s * Math.PI / 2), [s * (ancho / 2 + 0.06), 0, 0]])])), comun(tl, 'medidor|' + tono, () => new THREE.MeshStandardMaterial({ color: tono, roughness: 0.5 })), g);
  pieza(tl.guardar(cajita(ancho * 0.88, alto * 0.84, 0.05, 0.02)), comun(tl, 'caratula', () => new THREE.MeshStandardMaterial({ color: '#F6F4EE', roughness: 0.6 })), g, 0, 0, h / 2);
  for (let i = 0; i <= marcas; i++) { const a = 0.95 - 1.9 * i / marcas, m = i % 5 === 0, l = m ? 0.17 : 0.09; L.push([new THREE.BoxGeometry(m ? 0.04 : 0.02, l, 0.012), [-Math.sin(a) * (R - l / 2), py + Math.cos(a) * (R - l / 2), h / 2 + 0.032], [0, 0, a]]); }
  L.push([new THREE.TorusGeometry(R, 0.012, 4, 30, 1.9), [0, py, h / 2 + 0.032], [0, 0, Math.PI / 2 - 0.95]]); pieza(tl.guardar(juntar(L)), raya, g);
  const aguja = enGrupo(tl, { x: 0, y: py, z: h / 2 + 0.06, padre: g }), rojo = tl.guardar(new THREE.MeshStandardMaterial({ color: '#C8323C', roughness: 0.5 }));
  pieza(tl.guardar(juntar([[new THREE.CylinderGeometry(0.008, 0.03, R * 0.92, 6), [0, R * 0.46, 0]], [new THREE.CylinderGeometry(0.085, 0.085, 0.06, 18).rotateX(Math.PI / 2)]])), rojo, aguja);
  const poner = (k) => { aguja.rotation.z = 0.95 - 1.9 * Math.min(1, Math.max(0, k)); }; poner(0);
  return { g, aguja, poner };
}

/* ---------- cristales y trozos, con su forma de verdad ---------- */
const desdeCaras = (V, caras) => { // caras planas: cada una con sus propios puntos
  const pos = [], uv = []; for (const c of caras) for (let i = 1; i < c.length - 1; i++) for (const k of [c[0], c[i], c[i + 1]]) { pos.push(...V[k]); uv.push(V[k][0], V[k][2]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
};
const irregular = (geo, semilla, cuanto, [sx, sy, sz]) => { // la misma piedra en todos los equipos: el empujón sale de cada punto
  const P = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const a = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7 + semilla * 4.1) * 43758.5, k = 1 + cuanto * (2 * (a - Math.floor(a)) - 1); P.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz); }
  geo.computeVertexNormals(); return geo;
};
// a tamaño 1 miden cerca de 2 de ancho, como una esfera de radio 1
export const CRISTAL = {
  // sal de mesa (NaCl): cubos
  cubo: () => { const L = 0.86; return new THREE.BoxGeometry(2 * L, 2 * L, 2 * L); },
  // sulfato de cobre pentahidratado: prismas inclinados (triclínicos), con dos cantos cortados
  prisma: () => { const base = [[-0.95, -0.35], [-0.2, -0.62], [0.95, -0.62], [0.95, 0.35], [0.2, 0.62], [-0.95, 0.62]], V = []; for (const y of [-0.62, 0.62]) for (const [x, z] of base) V.push([x + y * 0.42, y, z * 0.95 + y * 0.2]);
    return desdeCaras(V, [[0, 1, 2, 3, 4, 5], [11, 10, 9, 8, 7, 6], ...[0, 1, 2, 3, 4, 5].map((i) => { const j = (i + 1) % 6; return [i, i + 6, j + 6, j]; })]); },
  // azúcar: granos con caras, algo más largos que anchos
  grano: () => irregular(new THREE.IcosahedronGeometry(1, 0), 3, 0.14, [1.05, 0.8, 0.85]),
  // metal: trozos irregulares
  trozo: () => irregular(new THREE.IcosahedronGeometry(1, 1), 7, 0.24, [1.08, 0.72, 0.9]),
};
/** Un montón de cristales en una sola malla. tipo: 'cubo' | 'prisma' | 'grano' | 'trozo'. poner(f): f(i) → [x, y, z, radio] o null.
 *  Cada uno gira distinto, siempre igual; acostados: solo giran sobre el piso. enAgua: se pintan después del líquido, enteros */
export function cristales(tl, { tipo = 'cubo', n = 30, color = '#F5F7FA', material = null, semilla = 1, acostados = false, enAgua = false, padre = tl.raiz } = {}) {
  const m = material || tl.guardar(new THREE.MeshStandardMaterial(tipo === 'trozo' ? { ...acabado('metal', color), flatShading: true } : { ...acabado('cristal', color), flatShading: true }));
  if (enAgua) enLiquido(m);
  const c = copias(tl.guardar, CRISTAL[tipo](), m, n, padre), r = azarFijo(semilla * 977 + n), e = new THREE.Euler();
  c.malla.renderOrder = ORDEN_DENTRO;
  const giros = Array.from({ length: n }, () => { const [a, b, d] = [r(), r(), r()]; return new THREE.Quaternion().setFromEuler(e.set(acostados ? 0 : (a - 0.5) * 1.3, b * 6.28, acostados ? 0 : (d - 0.5) * 1.3)); });
  return { malla: c.malla, mat: m, poner: (f) => c.poner(f, 1, (i) => giros[i]) };
}

/* ---------- clavo de hierro ---------- */
// De una pieza: punta, vástago y cabeza. Mide 3,2 de alto con el origen a 1,75 de la punta
export const geoClavo = () => torno([[0, -1.75], [0.14, -1.33], [0.14, 1.31], [0.2, 1.34], [0.35, 1.36], [0.37, 1.39], [0.37, 1.43], [0.34, 1.46], [0, 1.47]], LIVIANO ? 14 : 20);

/* ---------- burbujas, vapor y humo ---------- */
// Burbujas de un gas: nacen siempre en los mismos puntos, crecen al subir y se rompen en la superficie. Solo se ven con fuerza > 0:
// las pide la escena cuando hay un gas que se produce o un líquido que hierve; disolver no hace burbujas.
export function burbujas(tl, { n = 30, radio = 0.8, r = 0.07, puntos = 7, semilla = 5, color = '#FFFFFF', padre = tl.raiz, x = 0, z = 0 } = {}) {
  const m = tl.guardar(new THREE.MeshStandardMaterial({ color, roughness: 0.08, transparent: true, opacity: 0.6, depthWrite: false }));
  const c = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10), m, n, padre), q = azarFijo(semilla); c.malla.renderOrder = ORDEN_DENTRO;
  const nacen = Array.from({ length: puntos }, () => { const a = q() * 6.28, R = Math.sqrt(q()) * radio; return [x + Math.cos(a) * R, z + Math.sin(a) * R]; });
  const b = Array.from({ length: n }, (_, i) => ({ en: nacen[i % puntos], fase: q(), v: 0.75 + 0.5 * q(), t: 0.7 + 0.6 * q(), va: q() * 6.28 }));
  return {
    malla: c.malla,
    /** t: reloj · y0, y1: fondo y superficie · fuerza 0–1: cuántas hay */
    poner(t, y0, y1, fuerza = 1) {
      c.poner((i) => { if (i >= n * fuerza) return null; const o = b[i], f = (t * 0.55 * o.v + o.fase) % 1, R = r * o.t * (0.45 + 0.75 * f), y = y0 + (y1 - y0) * f; if (y + R > y1) return null; return [o.en[0] + 0.05 * Math.sin(t * 3 + o.va + f * 6), y, o.en[1] + 0.05 * Math.cos(t * 2.6 + o.va + f * 5), R]; });
    },
  };
}
// Bocanadas difusas, siempre de frente a la cámara, cada una con su opacidad. El vapor lleva el centro apenas más oscuro: así también
// se ve sobre un fondo claro
const matBocanada = (tono, borde) => new THREE.ShaderMaterial({
  uniforms: { uTono: { value: new THREE.Color(tono) }, uBorde: { value: new THREE.Color(borde) } },
  vertexShader: `attribute float aOp; varying float vOp; varying vec2 vP;
    void main(){ vOp = aOp; vP = position.xy; mat4 M = modelViewMatrix * instanceMatrix; vec4 c = M * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * length(M[0].xyz); gl_Position = projectionMatrix * c; }`,
  fragmentShader: `uniform vec3 uTono; uniform vec3 uBorde; varying float vOp; varying vec2 vP;
    void main(){ float d = length(vP); if (d > 1.0) discard; float a = 1.0 - smoothstep(0.15, 1.0, d);
      gl_FragColor = vec4(mix(uTono, uBorde, smoothstep(0.1, 0.8, d)), a * vOp);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false,
});
function columnaDeAire(tl, { n, tono, borde, opacidad, crece, x = 0, y = 0, z = 0, ancho = 1, hondo = ancho * 0.6, alto = 1.8, r = 0.28, rapidez = 0.35, semilla = 9, padre = tl.raiz }) {
  const geo = new THREE.PlaneGeometry(2, 2), op = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aOp', op);
  const c = copias(tl.guardar, geo, tl.guardar(matBocanada(tono, borde)), n, padre), q = azarFijo(semilla); c.malla.renderOrder = 6; c.malla.userData.decorado = true;
  const b = Array.from({ length: n }, (_, i) => ({ fase: (i + q() * 0.6) / n, dx: q() - 0.5, dz: q() - 0.5, t: 0.75 + 0.5 * q(), va: q() * 6.28 }));
  c.poner(() => null);
  return {
    malla: c.malla,
    /** t: reloj · fuerza 0–1 · en: { x, y } si la fuente se movió */
    vivir(t, fuerza = 1, en = null) {
      const X = en && en.x !== undefined ? en.x : x, Y = en && en.y !== undefined ? en.y : y;
      c.poner((i) => {
        if (fuerza < 0.02) return null;
        const o = b[i], f = (t * rapidez + o.fase) % 1, k = fuerza * opacidad * suave(f, 0, 0.18) * (1 - f) ** 1.4; op.setX(i, k);
        return [X + o.dx * ancho * (1 + 0.5 * f) + 0.13 * Math.sin(t * 1.1 + o.va + f * 4) * f, Y + alto * f, z + o.dz * hondo, r * o.t * (0.6 + crece * f)];
      });
      op.needsUpdate = true;
    },
  };
}
/** Vapor de agua: blanco, tenue y que se deshace al subir. Parte apagado; vivir(t, fuerza) */
export const velo = (tl, op = {}) => columnaDeAire(tl, { n: LIVIANO ? 9 : 14, tono: '#C6D2E1', borde: '#F2F6FA', opacidad: 0.25, crece: 1.3, ...op });
/** Humo de una combustión: gris y más denso */
export const humo = (tl, op = {}) => columnaDeAire(tl, { n: LIVIANO ? 12 : 20, tono: '#6A7080', borde: '#4A505E', opacidad: 0.55, crece: 1.6, alto: 2.6, ...op });

/* ---------- mesón y sombras de contacto ---------- */
/** Manchas de apoyo, todas en una malla. lugares: [[x, z, radio x, radio z], …] sobre la altura y */
export function sombras(tl, y, lugares, padre = tl.raiz) {
  const g = juntar(lugares.map(([x, z, rx, rz = rx]) => { const q = new THREE.PlaneGeometry(rx * 2.6, rz * 2.6); q.rotateX(-Math.PI / 2); return [q, [x, 0, z]]; }));
  const o = pieza(tl.guardar(g), comun(tl, 'contacto', () => new THREE.MeshBasicMaterial({ map: microtex.contacto(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })), padre, 0, y + 0.012, 0, -1);
  o.userData.decorado = true; return sinToque(o);
}
/** Mesón con cantos redondeados: la cubierta queda en y. tono: madera (por defecto) o { liso: '#color' } · apoyos: como en sombras() */
export function mesa(tl, { ancho = 10, fondo = 3, alto = 0.3, x = 0, y = 0, z = 0, tono = '#CDB08A', liso = null, apoyos = [], padre = tl.raiz } = {}) {
  const g = enGrupo(tl, { x, y, z, padre }), geo = cajita(ancho, alto, fondo, Math.min(0.12, alto * 0.4));
  if (!liso) { const U = geo.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * Math.max(1, ancho / 5), U.getY(i)); }
  const tabla = pieza(tl.guardar(geo), liso ? comun(tl, 'mesa|' + liso, () => new THREE.MeshStandardMaterial({ color: liso, roughness: 0.6 })) : matMadera(tl, tono), g, 0, -alto / 2, 0);
  const manchas = apoyos.length ? sombras(tl, 0, apoyos, g) : null;
  return { g, tabla, manchas };
}
