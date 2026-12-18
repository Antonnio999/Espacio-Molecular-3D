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

/* ---------- estado común: calidad del vidrio y de las sombras ---------- */
// transmisión (vidrio que deja ver y refracta lo de atrás): solo en equipos con tarjeta de video; las sombras de las
// piezas solo se ven con el piso encendido (D8). Si el equipo anda a menos de 30 cuadros por segundo durante 3 s, ambas se apagan.
const estado = { transmision: !LIVIANO, sombras: true, degradado: false, vigilar: true };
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

/* ---------- perfiles torneados (radio, altura) ---------- */
const V2 = (x, y) => new THREE.Vector2(x, y);
// cada perfil sube por fuera, da la vuelta en el borde y baja por dentro hasta el centro del fondo
const PERFILES = {
  vaso: (r, a, g, f) => [[0, 0], [r * 0.62, 0], [r - 0.28, 0.03], [r - 0.07, 0.16], [r, 0.42], [r, a - 0.25], [r + 0.07, a - 0.1], [r + 0.09, a],
    [r - g * 0.35, a + 0.02], [r - g, a - 0.12], [r - g, f + 0.5], [r - g - 0.1, f + 0.14], [r - g - 0.45, f], [0, f]],
  // Erlenmeyer: cuerpo cónico y cuello angosto
  matraz: (r, a, g, f) => { const c = r * 0.3; return [[0, 0], [r * 0.7, 0], [r - 0.22, 0.05], [r, 0.4], [c + 0.2, a * 0.62], [c, a * 0.7], [c, a - 0.22], [c + 0.12, a - 0.07], [c + 0.15, a],
    [c - g * 0.35, a + 0.02], [c - g, a - 0.2], [c - g, a * 0.7], [c + 0.2 - g, a * 0.62], [r - g, f + 0.45], [r - g - 0.25, f + 0.06], [r * 0.7, f], [0, f]]; },
  // probeta: angosta y alta, con pie ancho
  probeta: (r, a, g, f) => [[0, 0], [r + 1.1, 0], [r + 1.1, 0.3], [r + 0.55, 0.55], [r, 1.5], [r, a - 0.2], [r + 0.06, a - 0.08], [r + 0.08, a],
    [r - g * 0.35, a + 0.02], [r - g, a - 0.1], [r - g, f + 0.4], [r - g - 0.1, f + 0.08], [0, f]],
};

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
  const seg = LIVIANO ? 28 : 56;

  /* ----- materiales ----- */
  const M = {
    // vidrio: con transmisión (escritorio) o transparente simple (celular o si baja el rendimiento, D12)
    vidrio(opc = {}) {
      const { color = '#E6F1FB', opacidad = 0.25 } = opc;
      if (estado.transmision) {
        return guardar(new THREE.MeshPhysicalMaterial({ color, transmission: 0.9, roughness: 0.05, thickness: 0.2, ior: 1.5, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide }));
      }
      return guardar(new THREE.MeshStandardMaterial({ color, transparent: true, opacity: opacidad, roughness: 0.08, metalness: 0, depthWrite: false, envMapIntensity: 1, side: THREE.DoubleSide }));
    },
    agua: (color = '#4C9BE0') => mat('agua|' + color, () => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.46, roughness: 0.04, metalness: 0, depthWrite: false, envMapIntensity: 1 })),
    metal: (color = '#8A93A3') => mat('metal|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.5, map: microtex.grano(), envMapIntensity: 1 })),
    plastico: (color = '#2B5FD9') => mat('plastico|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.55, envMapIntensity: 0.8 })),
    madera: (color = '#C99A5B') => mat('madera|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.75, map: microtex.vetas(), envMapIntensity: 0.6 })),
    // el color de las partículas (sal, azúcar): blancas, con el brillo de un cristalito
    cristal: (color = '#F5F7FA') => mat('cristal|' + color, () => new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.3, envMapIntensity: 1 })),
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
    recipiente({ tipo = 'vaso', radio = 3.5, alto = 9.5, grosor = 0.18, fondo = 0.35, vidrio } = {}) {
      const clave = `rec|${tipo}|${radio}|${alto}|${grosor}|${fondo}`;
      const g = geo(clave, () => new THREE.LatheGeometry(PERFILES[tipo](radio, alto, grosor, fondo).map(([x, y]) => V2(x, y)), seg));
      const malla = new THREE.Mesh(g, vidrio || M.vidrio());
      malla.renderOrder = 2;
      vidrios.push({ malla, opc: vidrio ? null : {} });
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
        const color = '#E6F1FB';
        const simple = guardar(new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.25, roughness: 0.08, metalness: 0, depthWrite: false, envMapIntensity: 1, side: THREE.DoubleSide }));
        v.malla.material.dispose(); v.malla.material = simple;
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
