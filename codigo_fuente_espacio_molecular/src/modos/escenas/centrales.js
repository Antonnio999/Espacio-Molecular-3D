// Las centrales del generador (OA 9): cómo se ven. Qué gira, con qué rapidez y cuándo corre el agua, el viento o el vapor lo decide
// generador.js: aquí nada se mueve solo. Con el imán quieto no cae agua, no sopla viento, no sale vapor y la rueda no gira.
// Todas entregan el giro en el mismo lugar: una polea en (TX, EY), detrás, que mueve la correa del generador.
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar, sinOrilla } from '../../arte3d.js';
import { TONO, terreno, bloque, tubo, unir, arbol, rocas, ruido, crearPaisaje } from '../../paisaje.js';
import { copias, juntar, velo, humo } from '../../piezas.js';
import { fuego } from './reac_comun.js';
import { suave } from './util.js';

export const TX = -4.6, EY = -0.3, ZP = -0.85;      // la turbina, la altura del eje y el plano de la correa
export const POLEA = { rueda: 0.5, iman: 0.3 };     // 0,3 / 0,5 = 0,6: por eso la turbina da 0,6 vueltas por cada una del imán
const GIRO = LIVIANO ? 26 : 44, PI = Math.PI;
const HIERRO = '#8A93A3', CLARO = '#C3CAD4', OSCURO = TONO.metalOscuro;
const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/* ---------- piezas que giran: torneadas alrededor del eje z ---------- */
const torno = (perfil, n = GIRO) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateX(PI / 2);
// aro de sección rectangular, de radio r0 a r1 y grueso g
const aro = (r0, r1, g, n) => torno([[r0, -g / 2], [r1, -g / 2], [r1, g / 2], [r0, g / 2], [r0, -g / 2]], n);
const disco = (r, g, n = 20) => torno([[0, -g / 2], [r - g * 0.2, -g / 2], [r, -g * 0.3], [r, g * 0.3], [r - g * 0.2, g / 2], [0, g / 2]], n);
/** Polea acanalada, con masa y tres huecos pintados: deja ver que gira */
export const polea = (r, z) => [
  { geo: torno([[0, -0.07], [r - 0.03, -0.07], [r + 0.03, -0.06], [r - 0.03, 0], [r + 0.03, 0.06], [r - 0.03, 0.07], [0, 0.07]], 32), tono: HIERRO, en: [0, 0, z] },
  { geo: disco(r * 0.3, 0.24, 16), tono: OSCURO, en: [0, 0, z] },
  ...[0, 1, 2].map((i) => ({ geo: disco(r * 0.2, 0.17, 12), tono: OSCURO, en: [Math.cos(i * PI * 2 / 3 + 0.5) * r * 0.62, Math.sin(i * PI * 2 / 3 + 0.5) * r * 0.62, z] })),
];
export const ejeZ = (r, z0, z1, n = 14) => ({ geo: new THREE.CylinderGeometry(r, r, z1 - z0, n).rotateX(PI / 2), tono: CLARO, en: [0, 0, (z0 + z1) / 2] });
// lo que gira de cada central: un grupo en el eje, con su polea
function rotor(K, g, piezas) {
  const r = new THREE.Group(); r.position.set(TX, EY, 0); g.add(r);
  K.malla(unir([...piezas, ...polea(POLEA.rueda, ZP)]), { brillo: true, padre: r });
  return r;
}

/* ---------- agua que corre: una cinta con vetas de espuma que avanzan ---------- */
const AGUA = RGB('#2E86C8'), HONDA = RGB('#1F5E93'), ESPUMA = RGB('#EAF4FC');
/** camino: [[x, y], …] en el plano de la rueda. cinta.correr(t): las vetas avanzan; sin correr no se ve */
function cinta(K, g, camino, { z = 0.2, ancho = 0.4, grueso = 0.1, espuma = 0.35, crece = 0, pasos = LIVIANO ? 18 : 34 } = {}) {
  const curva = new THREE.CatmullRomCurve3(camino.map(([x, y]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), m = 5, pos = [], idx = [], largo = curva.getLength();
  for (let i = 0; i <= pasos; i++) {
    const u = i / pasos, p = curva.getPointAt(u), t = curva.getTangentAt(u), n = [-t.y, t.x], a = ancho * (1 + crece * u), h = grueso * (1 - 0.35 * u);
    for (const cara of [1, -1]) for (let j = 0; j < m; j++) { const w = (j / (m - 1) - 0.5) * a * cara, k = cara * h / 2 * (1 - 0.5 * Math.abs(j / (m - 1) - 0.5) * 2); pos.push(p.x + n[0] * k, p.y + n[1] * k, z + w); }
  }
  const f = m * 2;
  for (let i = 0; i < pasos; i++) for (let j = 0; j < f; j++) { const a = i * f + j, b = i * f + (j + 1) % f; idx.push(a, a + f, b, b, a + f, b + f); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const C = new THREE.BufferAttribute(new Float32Array(pos.length), 3); C.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('color', C);
  const o = K.malla(geo, { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, transparent: true, opacity: 0.88, side: THREE.DoubleSide, forceSinglePass: true })), padre: g });
  o.visible = false; o.raycast = () => {};
  const veta = ruido(17);
  return {
    correr(t) {
      o.visible = true;
      for (let i = 0; i <= pasos; i++) for (let j = 0; j < f; j++) {
        const s = i / pasos * largo, k = Math.min(1, Math.max(0, espuma + 0.75 * veta((s - t * 1.7) * 2.6, j * 1.9) + 0.35 * (i / pasos) ** 2)), q = (i * f + j) * 3;
        for (let c = 0; c < 3; c++) C.array[q + c] = AGUA[c] + (ESPUMA[c] - AGUA[c]) * k;
      }
      C.needsUpdate = true;
    },
    parar() { o.visible = false; },
  };
}

/* ---------- agua: represa, compuerta, canal y rueda de cangilones ---------- */
const CANG = 12, NIVEL = 1.3, RIO = -2.2;
const ondas = ruido(23);
function valle(X, Z) { // el embalse arriba a la izquierda, el río abajo y el cerro atrás
  const piso = X < -6.2 ? -1.25 : -2.55, k = suave((-1 - Z) / 0.62);
  const cerro = X < -6.3 ? 1.62 : -0.75 - 0.5 * (X + 4.6) / 2 + 2.2 * suave((-5.2 - X) / 1.1);
  return piso + (Math.min(1.7, cerro) + 0.16 * ondas(X * 1.3, Z * 1.6) - piso) * k;
}
const [PASTO, PASTO2, ARENA, FONDO] = [TONO.pasto, TONO.pastoOscuro, TONO.arena, '#7D7468'].map(RGB);
function hidro(app, g) {
  const rel = { t: 0 }, K = crearPaisaje({ ambiente: rel });
  K.malla(terreno({ ancho: 5.5, fondo: 2.6, radio: 0.14, bisel: 0.1, celda: LIVIANO ? 0.42 : 0.22, xs: [-1, 0.7], zs: [-0.45, -0.75], relieve: (x, z) => valle(x - 5.2, z - 0.55),
    tono: (x, z, y) => (z > -0.5 ? FONDO : y < RIO + 0.3 ? ARENA : mezcla(PASTO, PASTO2, 0.5 + 0.5 * ondas(x * 1.7, z * 2.3))), capas: [[-2.72, TONO.tierra], [-2.98, TONO.roca]] }), { en: [-5.2, 0, -0.55], material: K.suelo(), padre: g }).raycast = () => {};

  /* presa de hormigón con talud: la parte de adelante está cortada justo por el canal */
  const P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro });
  const muro = (alto, z0, z1) => {
    const f = new THREE.Shape(); f.moveTo(-6.54, -2.6); f.lineTo(-6.54, alto); f.lineTo(-6.2, alto); f.lineTo(-6.2, Math.min(alto - 0.05, 0.95)); f.quadraticCurveTo(-6.08, -0.7, -5.72, -2.6); f.closePath();
    const b = 0.025, e = new THREE.ExtrudeGeometry(f, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 8 }); e.translate(0, 0, z0 + b); return e;
  };
  pon(muro(1.62, -1.3, -0.1), TONO.hormigon); pon(muro(0.97, -0.12, 0.68), '#C2BFB6');
  for (let i = 0; i < 5; i++) pon(bloque(0.03, 0.03, 1.2, 0), '#97948B', [-6.19 + 0.02, 1.36 - i * 0.08, -0.7]);
  for (let i = 0; i < 5; i++) pon(tubo([[-6.25, 1.62, -1.2 + i * 0.26, 0.015], [-6.25, 1.84, -1.2 + i * 0.26, 0.015]], 5, 1), OSCURO); // baranda
  pon(tubo([[-6.25, 1.84, -1.25, 0.018], [-6.25, 1.84, -0.12, 0.018]], 5, 1), OSCURO);
  // canal, con sus tornapuntas
  pon(bloque(1.5, 0.05, 0.56, 0.015), HIERRO, [-5.47, 0.95, 0.2], [0, 0, -0.03]);
  for (const s of [-1, 1]) { pon(bloque(1.5, 0.13, 0.04, 0.012), '#7A8494', [-5.47, 1.0, 0.2 + s * 0.27], [0, 0, -0.03]); pon(tubo([[-6.3, 0.1, 0.2 + s * 0.22, 0.032], [-5.35, 0.93, 0.2 + s * 0.22, 0.032]], 6, 1), OSCURO); }
  // marco de la compuerta y machón de la rueda
  for (const z of [-0.14, 0.64]) pon(bloque(0.08, 1.2, 0.08, 0.015), OSCURO, [-6.44, 1.56, z]);
  pon(bloque(0.12, 0.1, 0.92, 0.02), OSCURO, [-6.44, 2.18, 0.25]);
  pon(new THREE.CylinderGeometry(0.2, 0.46, 2.3, 4, 1).rotateY(PI / 4), TONO.hormigon, [TX, -1.5, -0.52]); pon(bloque(0.42, 0.36, 0.3, 0.05), OSCURO, [TX, EY, -0.52]);
  K.malla(unir(P), { padre: g });
  const compuerta = K.malla(unir([{ geo: bloque(0.07, 0.42, 0.7, 0.02), tono: TONO.naranjo }, ...[-0.12, 0.12].map((y) => ({ geo: bloque(0.1, 0.05, 0.7, 0), tono: '#96704F', en: [0, y, 0] })), { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), tono: OSCURO, en: [0, 0.55, 0] }]), { en: [-6.44, 1.18, 0.25], padre: g });

  /* agua quieta: el embalse y el río, con la cara del corte a la vista */
  const honda = (y0, y1) => (x, y) => mezcla(HONDA, AGUA, suave((y - y0) / (y1 - y0)));
  K.malla(unir([{ geo: bloque(1.4, NIVEL + 1.35, 1.78, 0), tono: honda(-1.2, NIVEL), en: [-7.2, (NIVEL - 1.35) / 2, -0.19] }, { geo: bloque(3.2, 0.42, 1.75, 0), tono: honda(-2.6, RIO), en: [-4.13, RIO - 0.21, -0.18] }]),
    { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, transparent: true, opacity: 0.9 })), padre: g });
  const espejo = K.agua({ forma: { ancho: 1.4, fondo: 1.78, orilla: 0.12 }, ola: 0.02, en: [-7.2, NIVEL + 0.01, -0.19], padre: g });
  K.agua({ forma: { ancho: 3.2, fondo: 1.75, orilla: 0.15 }, ola: 0.03, en: [-4.13, RIO + 0.01, -0.18], material: espejo.material, padre: g });

  /* rueda: dos aros por lado, seis rayos y doce cangilones que se abren hacia el agua que llega */
  const R = [ejeZ(0.09, -0.95, 0.6), { geo: disco(0.2, 0.62, 18), tono: OSCURO, en: [0, 0, 0.2] }, { geo: torno([[0.79, -0.24], [0.79, 0.24], [0.76, 0.24], [0.76, -0.24], [0.79, -0.24]]), tono: '#6F7989', en: [0, 0, 0.2] }];
  for (const s of [-1, 1]) {
    R.push({ geo: aro(0.74, 0.84, 0.05), tono: CLARO, en: [0, 0, 0.2 + s * 0.26] }, { geo: aro(1.1, 1.17, 0.05), tono: CLARO, en: [0, 0, 0.2 + s * 0.26] });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; R.push({ geo: bloque(0.62, 0.075, 0.05, 0.015), tono: CLARO, en: [Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.2 + s * 0.26], giro: [0, 0, a] }); }
  }
  for (let i = 0; i < CANG; i++) {
    const a = i / CANG * PI * 2, en = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0.2];
    R.push({ geo: bloque(0.3, 0.04, 0.48, 0.01), tono: TONO.camion, en: en(0.93, 0), giro: [0, 0, a] }, { geo: bloque(0.2, 0.04, 0.48, 0.01), tono: TONO.camion, en: en(1.11, 0.075), giro: [0, 0, a + 1.1] });
  }
  const r = rotor(K, g, R);
  // el agua que lleva cada cangilón mientras baja: es la que empuja la rueda
  const liquido = K.guardar(new THREE.MeshStandardMaterial({ color: '#3F97DA', roughness: 0.15 }));
  const carga = copias(K.guardar, bloque(0.3, 0.15, 0.46, 0.03), liquido, CANG, r), _q = new THREE.Quaternion(), EZ = new THREE.Vector3(0, 0, 1);
  const llenos = (giro) => carga.poner((i) => {
    const a = i / CANG * PI * 2, b = Math.atan2(Math.sin(a + giro), Math.cos(a + giro)); // dónde va ese cangilón ahora
    return b > -0.75 && b < 1.42 ? [Math.cos(a) * 0.95 - Math.sin(a) * 0.09, Math.sin(a) * 0.95 + Math.cos(a) * 0.09, 0.2, Math.min(1, (b + 0.75) / 0.5)] : null;
  }, 1, (i) => _q.setFromAxisAngle(EZ, i / CANG * PI * 2));

  /* agua en movimiento */
  const canal = cinta(K, g, [[-6.5, 1.13], [-5.9, 1.08], [-5.2, 1.05], [-4.72, 1.02], [-4.42, 0.9], [-4.24, 0.66]], { ancho: 0.46, grueso: 0.17, espuma: 0 });
  const caida = cinta(K, g, [[-3.72, -0.78], [-3.62, -1.05], [-3.55, -1.6], [-3.52, RIO]], { ancho: 0.34, grueso: 0.1, espuma: 0.22, crece: 0.4, pasos: LIVIANO ? 10 : 18 });
  const gotas = copias(K.guardar, new THREE.SphereGeometry(1, 8, 6), K.guardar(new THREE.MeshStandardMaterial({ color: '#D8EAF8', roughness: 0.15 })), 22, g), z = azar(5);
  const G = Array.from({ length: 22 }, () => [z(), z(), z(), z()]);
  const salpicar = (t) => gotas.poner((i) => {
    const [a, b, c, d] = G[i], f = (t * 1.5 + a) % 1, arriba = i < 8, x0 = arriba ? -4.24 : -3.52, y0 = arriba ? 0.72 : RIO, dx = (b - 0.5) * 0.9;
    return [x0 + dx * f, y0 + (0.5 + 0.5 * c) * f * 1.5 - 1.9 * f * f, 0.2 + (d - 0.5) * 0.7 * (0.4 + f), 0.035 * (1 - 0.5 * f)];
  });

  /* decorado: pinos en el cerro y rocas del río */
  const pino = (x, zz, e, s) => ({ geo: arbol({ tipo: 'pino', semilla: s }), en: [x, valle(x, zz) - 0.05, zz], escala: e });
  K.malla(unir([pino(-3.0, -1.52, 0.36, 3), pino(-3.55, -1.6, 0.3, 8), pino(-5.35, -1.58, 0.3, 5), { geo: rocas({ lista: [[0, 0, 0.2, '#968B7F'], [0.3, 0.1, 0.13, '#A99B8C']], semilla: 4 }), en: [-2.95, RIO - 0.1, -0.85] }, { geo: rocas({ lista: [[0, 0, 0.17, '#8E8377']], semilla: 6 }), en: [-5.35, RIO - 0.08, -0.8] }]), { padre: g }).raycast = () => {};

  let q0 = 0;
  return {
    giro(q) { r.rotation.z = q0 = -q; },
    mover(t, corre) {
      compuerta.position.y = corre ? 1.52 : 1.18;
      if (!corre) { canal.parar(); caida.parar(); carga.poner(() => null); gotas.poner(() => null); return; }
      rel.t = t; canal.correr(t); caida.correr(t * 1.3); llenos(q0); salpicar(t);
    },
    salir: K.dispose,
  };
}

/* ---------- la maqueta de las otras cuatro: el mismo pedazo de terreno cortado ---------- */
const SUELO = -2.3;
const maqueta = (K, g, { relieve = () => SUELO, tono = TONO.pasto, capas = [[-2.62, TONO.tierra], [-2.98, TONO.roca]], xs = [], zs = [] } = {}) => {
  const m = K.malla(terreno({ ancho: 5.5, fondo: 2.6, radio: 0.3, bisel: 0.1, celda: LIVIANO ? 0.5 : 0.26, xs, zs, relieve: (x, z) => relieve(x - 5.2, z - 0.55), tono: typeof tono === 'string' ? tono : (x, z, y) => tono(x - 5.2, z - 0.55, y), capas }), { en: [-5.2, 0, -0.55], material: K.suelo(), padre: g });
  m.raycast = () => {}; return m;
};
const verde = (X, Z) => mezcla(PASTO, PASTO2, 0.5 + 0.5 * ondas(X * 1.4, Z * 1.9));
const quieta = (...cosas) => cosas.forEach((o) => { o.raycast = () => {}; });

/* ---------- viento ---------- */
/** Aspa con perfil de ala: raíz redonda, cuerda ancha cerca del buje, punta fina y torcida de a poco. Nace en y = 0,1 y crece hacia +y.
 *  El borde grueso va hacia +x, que es hacia donde gira */
function aspa(largo, cuerda, n = LIVIANO ? 7 : 12, m = LIVIANO ? 8 : 12) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, r = 0.1 + (largo - 0.1) * u, a = suave(u / 0.2), c = (0.13 + (cuerda - 0.13) * a) * (1 - 0.72 * Math.max(0, u - 0.2) / 0.8), g = 0.13 * (1 - a) + a * (0.2 * c) * (1 - 0.4 * u), b = 0.5 * (1 - u) ** 2;
    for (let j = 0; j < m; j++) { const f = j / m * PI * 2, x = c * (0.5 * Math.cos(f) + 0.16 * a), z = g / 2 * Math.sin(f) * (1 + 0.5 * a * Math.cos(f)); pos.push(x * Math.cos(b) + z * Math.sin(b), r, -x * Math.sin(b) + z * Math.cos(b)); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  pos.push(0, largo + 0.012, 0); for (let j = 0; j < m; j++) idx.push(n * m + j, pos.length / 3 - 1, n * m + (j + 1) % m);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
const [BLANCO, PUNTA] = ['#EDF1F6', '#BF7463'].map(RGB);
// las tres aspas y su buje. La franja de la punta deja ver que giran
const helice = (largo, cuerda, z = 0) => [
  { geo: torno([[0, -0.2], [0.2, -0.2], [0.22, -0.05], [0.2, 0.08], [0.13, 0.2], [0, 0.25]], 20), tono: CLARO, en: [0, 0, z] },
  ...[0, 1, 2].map((i) => ({ geo: aspa(largo, cuerda), tono: (x, y) => (Math.abs(Math.hypot(x, y) - largo * 0.86) < largo * 0.05 ? PUNTA : BLANCO), en: [0, 0, z], giro: [0, 0, i * PI * 2 / 3] }))];
const mastil = (alto) => [{ geo: new THREE.CylinderGeometry(0.1, 0.18, alto, LIVIANO ? 14 : 24), tono: '#DCE2EA', en: [0, alto / 2, 0] }, { geo: new THREE.CylinderGeometry(0.3, 0.34, 0.08, LIVIANO ? 14 : 24), tono: TONO.hormigon, en: [0, 0.03, 0] }, { geo: bloque(0.14, 0.26, 0.06, 0.015), tono: OSCURO, en: [0, 0.24, 0.16] }];
const loma = (X, Z) => SUELO - 0.12 + 0.32 * suave((-0.4 - Z) / 1.1) + 0.42 * suave((-6 - X) / 1.6) + 0.07 * ondas(X * 1.1, Z * 1.3);
function eolica(app, g) {
  const K = crearPaisaje({ ambiente: { t: 0 } });
  maqueta(K, g, { relieve: loma, tono: (X, Z, y) => mezcla(verde(X, Z), ARENA, 0.25 * suave((ondas(X * 0.9 + 4, Z) - 0.1) * 2)) });
  const zt = -0.3, y0 = loma(TX, zt) - 0.03;
  K.malla(unir([...mastil(EY - y0 - 0.1).map((p) => ({ ...p, en: [TX, y0 + p.en[1], zt + p.en[2]] })), { geo: bloque(0.4, 0.36, 0.92, 0.08), tono: '#DCE2EA', en: [TX, EY, -0.28] }, { geo: bloque(0.26, 0.05, 0.3, 0.01), tono: OSCURO, en: [TX, EY + 0.2, -0.45] }]), { brillo: true, padre: g });
  const r = rotor(K, g, [ejeZ(0.08, -0.95, 0.2), ...helice(1.86, 0.34, 0.36)]);
  // es un parque: dos aerogeneradores más, al fondo
  const chicos = [[-7.1, -1.2, 0.5, 0.7], [-3.05, -1.3, 0.44, 2.1]].map(([x, z, e, fase]) => {
    const o = new THREE.Group(); o.position.set(x, loma(x, z) - 0.02, z); o.scale.setScalar(e); g.add(o);
    const alto = 3.6, h = new THREE.Group(); h.position.set(0, alto + 0.12, 0.3); o.add(h);
    K.malla(unir([...mastil(alto), { geo: bloque(0.36, 0.34, 0.8, 0.07), tono: '#DCE2EA', en: [0, alto + 0.12, -0.12] }]), { brillo: true, padre: o }); K.malla(unir(helice(1.8, 0.36)), { brillo: true, padre: h });
    return { h, fase };
  });
  quieta(K.sombras([[TX, y0 + 0.05, zt, 0.42, 0.36], ...[[-7.1, -1.2, 0.2], [-3.05, -1.3, 0.18]].map(([x, z, q]) => [x, loma(x, z) + 0.03, z, q])], g),
    K.malla(unir([[-5.75, -1.35, 0.34, 2], [-6.35, -1.55, 0.28, 6]].map(([x, z, e, s]) => ({ geo: arbol({ semilla: s }), en: [x, loma(x, z) - 0.04, z], escala: e })).concat({ geo: rocas({ lista: [[0, 0, 0.17, '#968B7F'], [0.26, 0.08, 0.11, '#A99B8C']], semilla: 3 }), en: [-3.3, loma(-3.3, 0.35) - 0.04, 0.35] })), { padre: g }));
  // el viento cruza las aspas de adelante hacia atrás: empuja a lo largo del eje
  const va = new THREE.Vector3(3.9, 0, -3.5), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), va.clone().normalize()), N = 12, z = azar(9), V = Array.from({ length: N }, (_, i) => [z(), -1.35 + 2.75 * (i + z() * 0.7) / N, z()]);
  const viento = copias(K.guardar, new THREE.CapsuleGeometry(0.02, 0.85, 2, 6), K.guardar(new THREE.MeshBasicMaterial({ color: '#6CAEDF', transparent: true, opacity: 0.8, toneMapped: false })), N, g);
  return {
    giro(a) { r.rotation.z = -a; chicos.forEach(({ h, fase }) => { h.rotation.z = -a - fase; }); },
    mover(t, corre) {
      viento.poner((i) => { if (!corre) return null; const [a, y, b] = V[i], f = (t * (0.55 + 0.2 * b) + a) % 1; return [TX - 2.75 + 0.9 * b + va.x * f, y + 0.06 * Math.sin(f * 7 + i), 1.95 + va.z * f, Math.sin(PI * f) ** 0.6]; }, 1, q);
    },
    salir: K.dispose,
  };
}

/* ---------- la turbina de vapor, igual en las tres centrales que calientan agua ---------- */
const VAPOR = { tono: '#AFC1D6', borde: '#F4F8FC' }; // con el centro más oscuro, para que se vea también sobre un fondo claro
const BOCA = [-5.42, 0.6]; // por dónde entra el vapor: arriba, empujando hacia la derecha
function turbinaVapor(K, g, piso, tl) {
  const P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), n = LIVIANO ? 18 : 26, media = (perfil) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), GIRO, -PI / 2 - 0.12, PI + 0.24).rotateX(PI / 2);
  // carcasa abierta: la mitad de abajo y el fondo. Por arriba se ven los álabes
  pon(media([[1.08, -0.3], [1.2, -0.3], [1.22, 0.02], [1.2, 0.34], [1.08, 0.34], [1.08, -0.3]]), '#6B7F99', [TX, EY, 0.18]); pon(disco(1.2, 0.07, GIRO), '#3E4B60', [TX, EY, -0.16]);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * PI * 2; pon(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6).rotateX(PI / 2), CLARO, [TX + Math.cos(a) * 1.13, EY + Math.sin(a) * 1.13, -0.11]); }
  for (const s of [-1, 1]) pon(bloque(0.34, 0.12, 0.62, 0.03), '#6B7F99', [TX + s * 1.32, EY, 0.16]);
  // zócalo de hormigón, con sus dos brazos
  pon(bloque(2.9, 0.26, 1.1, 0.04), TONO.hormigon, [TX, piso + 0.13, 0.02]); for (const s of [-1, 1]) pon(bloque(0.32, EY - 0.06 - piso, 0.6, 0.03), '#C2BFB6', [TX + s * 1.33, (EY - 0.06 + piso) / 2, 0.16]);
  K.malla(unir(P, { suelo: piso, alto: 0.4, sombra: 0.2 }), { brillo: true, padre: g });
  const R = [ejeZ(0.1, -0.95, 0.52), { geo: disco(0.36, 0.44, 26), tono: '#6F7C90', en: [0, 0, 0.2] }, { geo: disco(0.2, 0.56, 18), tono: OSCURO, en: [0, 0, 0.2] }, { geo: aro(0.99, 1.03, 0.34), tono: CLARO, en: [0, 0, 0.2] }];
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; R.push({ geo: bloque(0.66, 0.05, 0.36, LIVIANO ? 0 : 0.012).rotateX(0.75), tono: i % (n / 2) ? (i % 2 ? '#9BA7B8' : '#76849A') : TONO.naranjo, en: [Math.cos(a) * 0.67, Math.sin(a) * 0.67, 0.2], giro: [0, 0, a] }); }
  const r = rotor(K, g, R);
  // chorro de vapor en la boca de la cañería: el velo del laboratorio, acostado
  const lado = new THREE.Group(); lado.position.set(BOCA[0] - 0.02, BOCA[1] - 0.02, 0.5); lado.rotation.z = -PI / 2 + 0.12; g.add(lado);
  const vapor = velo({ raiz: lado, guardar: tl.guardar }, { n: LIVIANO ? 14 : 26, alto: 1.7, ancho: 0.1, r: 0.17, rapidez: 1.3, opacidad: 0.95, crece: 1.2, ...VAPOR });
  return { giro(a) { r.rotation.z = -a; }, vapor: (t, corre) => vapor.vivir(t, corre ? 1 : 0) };
}
// cañería de vapor: forrada, con bridas; termina en la boca de la turbina
const caneria = (puntos, tono = '#B9C2CE') => {
  const todos = [...puntos, [BOCA[0] - 0.32, BOCA[1], 0.24]], P = [{ geo: tubo(todos.map((p) => [...p, 0.1]), LIVIANO ? 7 : 12, todos.length * 7), tono }];
  P.push({ geo: new THREE.CylinderGeometry(0.075, 0.13, 0.36, 16).rotateZ(-PI / 2), tono: OSCURO, en: [BOCA[0] - 0.16, BOCA[1], 0.24] }, { geo: new THREE.CylinderGeometry(0.17, 0.17, 0.07, 16).rotateZ(PI / 2), tono: OSCURO, en: [BOCA[0] - 0.36, BOCA[1], 0.24] });
  return P;
};
const dueno = (K, g) => ({ raiz: g, guardar: K.guardar });

/* ---------- combustible: horno, caldera y chimenea ---------- */
function termica(app, g) {
  const K = crearPaisaje({ ambiente: { t: 0 } }), tl = dueno(K, g), P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro });
  maqueta(K, g, { tono: (X, Z) => mezcla(RGB('#A9A69C'), verde(X, Z), suave((Math.abs(X + 5.2) - 2.3) / 0.3 + (Z < -1.55 ? 1 : 0))) });
  const LAD = '#A47462', CX = -7.0;
  // horno de ladrillo con la boca abierta: adentro se ve la llama
  const f = new THREE.Shape(); f.moveTo(-0.8, 0); f.lineTo(0.8, 0); f.lineTo(0.8, 1.5); f.lineTo(-0.8, 1.5); f.closePath();
  const h = new THREE.Path(); h.moveTo(-0.48, 0.14); h.lineTo(-0.48, 0.72); h.absarc(0, 0.72, 0.48, PI, 0, true); h.lineTo(0.48, 0.14); h.closePath(); f.holes.push(h);
  pon(new THREE.ExtrudeGeometry(f, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: LIVIANO ? 8 : 14 }), LAD, [CX, SUELO, -0.35]);
  pon(bloque(1.6, 1.5, 0.7, 0.04), LAD, [CX, SUELO + 0.75, -0.72]); pon(bloque(1.06, 1.12, 0.04, 0), '#2A2024', [CX, SUELO + 0.66, -0.34]); pon(bloque(1.04, 0.05, 0.56, 0), '#4A3A36', [CX, SUELO + 0.15, -0.04]);
  for (let i = 0; i < 7; i++) pon(bloque(0.03, 0.05, 0.5, 0), OSCURO, [CX - 0.42 + i * 0.14, SUELO + 0.2, -0.03]); // parrilla
  for (let k = 0; k < 9; k++) { const a = PI * (k + 0.5) / 9; pon(bloque(0.13, 0.15, 0.05, 0.012), k % 2 ? '#C49A88' : '#B78876', [CX + Math.cos(a) * 0.56, SUELO + 0.72 + Math.sin(a) * 0.56, 0.31], [0, 0, a - PI / 2]); }
  pon(bloque(1.72, 0.1, 1.5, 0.03), '#8D8A84', [CX, SUELO + 1.54, -0.42]);
  // caldera: el cilindro donde hierve el agua
  const tapa = [[0, -0.78], [0.2, -0.77], [0.34, -0.7], [0.4, -0.58], [0.4, 0.58], [0.34, 0.7], [0.2, 0.77], [0, 0.78]];
  pon(new THREE.LatheGeometry(tapa.map(([r, y]) => new THREE.Vector2(r, y)), GIRO).rotateZ(PI / 2), '#9FAABA', [CX, -0.3, -0.12]);
  for (const x of [-0.45, 0, 0.45]) pon(new THREE.TorusGeometry(0.405, 0.022, 5, LIVIANO ? 20 : 32), OSCURO, [CX + x, -0.3, -0.12], [0, PI / 2, 0]); for (const x of [-0.45, 0.45]) pon(bloque(0.12, 0.2, 0.6, 0.02), OSCURO, [CX + x, -0.68, -0.12]);
  P.push(...caneria([[CX + 0.2, 0.05, -0.12], [CX + 0.24, 0.42, -0.08], [CX + 0.6, 0.6, 0.12]]));
  // chimenea con sus franjas
  pon(torno([[0.27, 0], [0.24, 0.3], [0.17, 3.85], [0.2, 3.9], [0.2, 4], [0.13, 4], [0.12, 3.6]], LIVIANO ? 16 : 26).rotateX(-PI / 2), (x, y) => RGB(y > 1.42 || (y > 0.86 && y < 1.14) ? '#E4DCD2' : '#A88B7E'), [-7.35, SUELO, -1.3]);
  K.malla(unir(P, { suelo: SUELO, alto: 0.5, sombra: 0.22 }), { padre: g });
  quieta(K.malla(unir([{ geo: rocas({ lista: [[0, 0, 0.2, '#3A3D45'], [0.27, 0.06, 0.16, '#33363D'], [-0.24, 0.08, 0.15, '#40434B'], [0.05, 0.2, 0.15, '#3A3D45'], [0.1, -0.16, 0.17, '#33363D']], semilla: 12 }), en: [-7.0, SUELO - 0.02, 0.5] }]), { padre: g }),
    K.sombras([[CX, SUELO + 0.02, -0.2, 1.1, 0.8], [TX, SUELO + 0.02, 0.02, 1.6, 0.7], [-7.0, SUELO + 0.022, 0.52, 0.42, 0.26]], g));
  const t0 = turbinaVapor(K, g, SUELO, tl), llama = fuego(tl, ['#F08A24', '#F4C542', '#E0571F'], CX, SUELO + 0.2, -0.05, 0.62, g);
  const nubes = humo(tl, { x: -7.35, y: 1.72, z: -1.3, ancho: 0.16, alto: 1.25, r: 0.2, crece: 1.5, padre: g });
  return { giro: t0.giro, mover(t, corre) { llama.vivir(t * 2, corre ? 1 : 0); nubes.vivir(t * 1.1, corre ? 1 : 0); t0.vapor(t, corre); }, salir: K.dispose };
}

/* ---------- uranio: reactor en corte y torre de enfriamiento ---------- */
// pared torneada con una abertura hacia la cámara, y las dos caras del corte tapadas. perfil: contorno cerrado, de abajo a arriba por fuera
function torneadoAbierto(perfil, abre, n = GIRO) {
  const v = perfil.map(([r, y]) => new THREE.Vector2(r, y)), geo = new THREE.LatheGeometry([...v, v[0]], n, abre / 2, PI * 2 - abre), caras = [1, -1].map((s) => {
    const c = new THREE.ShapeGeometry(new THREE.Shape(v)); if (s < 0) { const I = c.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } c.computeVertexNormals(); }
    return c.rotateY(s * abre / 2 - PI / 2);
  });
  return [geo, ...caras];
}
function nuclear(app, g) {
  const K = crearPaisaje({ ambiente: { t: 0 } }), tl = dueno(K, g), P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), CX = -6.95, CZ = -0.1;
  maqueta(K, g, { tono: (X, Z) => mezcla(RGB('#B1AEA5'), verde(X, Z), suave((Math.hypot((X + 5.2) / 2.75, (Z + 0.35) / 1.25) - 0.84) / 0.14)) });
  // edificio de contención, con la parte de adelante cortada
  const cupula = [], R = 0.86, H = 1.12; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2; cupula.push([R * Math.cos(a), H + 0.66 * Math.sin(a)]); }
  const dentro = []; for (let i = 10; i >= 0; i--) { const a = i / 10 * PI / 2; dentro.push([(R - 0.13) * Math.cos(a), H + 0.55 * Math.sin(a)]); }
  const [pared, ...cortes] = torneadoAbierto([[R, 0], [R, H], ...cupula.slice(1), ...dentro, [R - 0.13, 0]], 2.0);
  pon(pared, (x, y, z, nx, ny, nz) => ((x - CX) * nx + (z - CZ) * nz < 0 ? RGB('#8F8D88') : RGB('#D3CFC5')), [CX, SUELO, CZ]); cortes.forEach((c) => pon(c, '#A7A39A', [CX, SUELO, CZ])); pon(new THREE.CylinderGeometry(0.94, 0.97, 0.1, GIRO), '#A7A39A', [CX, SUELO + 0.04, CZ]);
  // vasija de acero, también abierta: adentro van las barras de combustible
  const [vasija, ...filos] = torneadoAbierto([[0, 0.02], [0.25, 0.05], [0.4, 0.17], [0.44, 0.32], [0.44, 0.95], [0.36, 0.95], [0.36, 0.34], [0.3, 0.2], [0, 0.12]], 2.2, LIVIANO ? 20 : 32);
  pon(vasija, '#8C97A8', [CX, SUELO + 0.14, CZ]); filos.forEach((c) => pon(c, '#5E6A7D', [CX, SUELO + 0.14, CZ]));
  pon(new THREE.LatheGeometry([[0.47, 0.93], [0.47, 1.01], [0.4, 1.05], [0.3, 1.19], [0.12, 1.26], [0, 1.27]].map(([r, y]) => new THREE.Vector2(r, y)), LIVIANO ? 20 : 32), '#9FAABA', [CX, SUELO + 0.14, CZ]);
  P.push(...caneria([[CX + 0.16, SUELO + 1.36, CZ], [CX + 0.2, -0.45, CZ], [CX + 0.26, 0.3, CZ + 0.02], [CX + 0.6, 0.6, 0.14]]));
  K.malla(unir(P, { suelo: SUELO, alto: 0.4, sombra: 0.16 }), { padre: g });
  // barras de uranio en el agua: brillan celeste, y solo mientras funciona
  const brillo = K.guardar(new THREE.MeshStandardMaterial({ color: '#8FA6BC', emissive: '#4FC4F2', emissiveIntensity: 0, roughness: 0.4 })), B = [];
  for (const [x, z] of [[-0.21, 0], [-0.07, 0.03], [0.07, 0.03], [0.21, 0], [-0.14, -0.14], [0, -0.14], [0.14, -0.14]]) B.push([new THREE.CylinderGeometry(0.045, 0.045, 0.62, LIVIANO ? 8 : 12), [CX + x, SUELO + 0.72, CZ + z + 0.06]]);
  K.malla(juntar(B), { material: brillo, padre: g });
  // torre de enfriamiento: suelta vapor de agua, no humo
  const TT = [-7.2, -1.3], torre = []; for (let i = 0; i <= 12; i++) { const y = i / 12 * 3.3, q = (y - 2.45) / 2.45; torre.push([0.42 * Math.sqrt(1 + 0.95 * q * q), y]); } for (let i = 12; i >= 8; i--) torre.push([torre[i][0] - 0.05, torre[i][1]]);
  K.malla(unir([{ geo: new THREE.LatheGeometry(torre.map(([r, y]) => new THREE.Vector2(r, y)), GIRO), tono: (x, y) => RGB(y > 0.86 ? '#C9C5BB' : '#DAD6CC'), en: [TT[0], SUELO, TT[1]] }], { suelo: SUELO, alto: 0.5, sombra: 0.25 }), { padre: g });
  quieta(K.sombras([[CX, SUELO + 0.02, CZ, 1.1, 0.95], [TX, SUELO + 0.02, 0.02, 1.6, 0.7]], g));
  const t0 = turbinaVapor(K, g, SUELO, tl), pluma = velo(tl, { n: LIVIANO ? 9 : 14, x: TT[0], y: 0.98, z: TT[1], ancho: 0.3, alto: 1.5, r: 0.36, crece: 1.2, opacidad: 0.6, rapidez: 0.3, padre: g, ...VAPOR });
  return { giro: t0.giro, mover(t, corre) { brillo.emissiveIntensity = corre ? 0.85 + 0.12 * Math.sin(t * 5) : 0; pluma.vivir(t, corre ? 1 : 0); t0.vapor(t, corre); }, salir: K.dispose };
}

/* ---------- calor de la Tierra: el corte del suelo, el pozo y un volcán ---------- */
const ALTO = -1.5; // aquí el suelo va más arriba: lo que importa está debajo
function geotermica(app, g) {
  const K = crearPaisaje({ ambiente: { t: 0 } }), tl = dueno(K, g), P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), PX = -6.35, PZ = 0.78;
  const cono = (X, Z) => { const d = Math.hypot((X + 7.2) / 1.3, (Z + 1.05) / 0.95), a = Math.atan2(Z + 1.05, X + 7.2); return 2.75 * Math.max(0, 1 - d * (1 + 0.07 * Math.sin(a * 7))) ** 1.35; };
  const sube = (X, Z) => ALTO + Math.min(2.3, cono(X, Z)) + 0.05 * ondas(X * 1.4, Z * 1.6) * (Z < -0.5 ? 1 : 0);
  const [NIEVE, MONTE, SECO] = [TONO.nieve, TONO.monteOscuro, '#A79C7E'].map(RGB);
  maqueta(K, g, { relieve: sube, tono: (X, Z, y) => (y > ALTO + 1.35 + 0.18 * ondas(X * 4, Z * 4) ? NIEVE : mezcla(SECO, MONTE, suave((y - ALTO - 0.08) / 0.4))), xs: [-2, -1.85, -2.15, -1.7, -2.3], zs: [-0.5, -0.35, -0.65, -0.2], capas: [[-1.78, TONO.tierra], [-2.22, TONO.roca], [-2.62, '#77604F']] });
  // roca muy caliente del fondo: es la que hierve el agua del subsuelo
  const calor = K.guardar(sinOrilla(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#7A2400', emissiveIntensity: 0.55, roughness: 0.8 }))), [FRIA, VIVA] = ['#6E4A3A', '#F0702A'].map(RGB);
  K.malla(unir([{ geo: terreno({ ancho: 5.5, fondo: 2.6, radio: 0.3, bisel: 0.01, celda: 2, capas: [[-0.36, '#FFFFFF']] }), tono: (x, y) => mezcla(VIVA, FRIA, suave((y + 2.98) / 0.38)), en: [0, -2.62, 0] }]), { material: calor, en: [-5.2, 0, -0.55], padre: g });
  // agua subterránea entre las rocas, a la vista en la cara del corte
  const napa = new THREE.Shape(), NP = 26, borde = (x, s1) => -2.41 + s1 * (0.12 + 0.035 * Math.sin(x * 3.1 + s1) + 0.03 * Math.sin(x * 7.3 + 2 * s1)) * suave(Math.min(x + 7.7, -2.7 - x) / 0.5);
  for (let i = 0; i <= NP; i++) { const x = -7.7 + 5 * i / NP; if (i) napa.lineTo(x, borde(x, 1)); else napa.moveTo(x, borde(x, 1)); } for (let i = NP - 1; i > 0; i--) { const x = -7.7 + 5 * i / NP; napa.lineTo(x, borde(x, -1)); } napa.closePath();
  const r0 = azar(14), vetas = [{ geo: new THREE.ExtrudeGeometry(napa, { depth: 0.02, bevelEnabled: false }), tono: '#4F9BD0', en: [0, 0, PZ - 0.04] }];
  for (let i = 0; i < (LIVIANO ? 12 : 22); i++) vetas.push({ geo: new THREE.SphereGeometry(1, 8, 5), tono: i % 2 ? '#8B7B6E' : '#7A6A5E', en: [-7.4 + 4.4 * (i + r0()) / (LIVIANO ? 12 : 22), -2.41 + 0.1 * (r0() - 0.5), PZ - 0.02], escala: [0.05 + 0.05 * r0(), 0.035 + 0.03 * r0(), 0.02] });
  // pozo: el tubo entubado baja hasta la capa caliente; arriba, el árbol de válvulas
  pon(new THREE.CylinderGeometry(0.1, 0.1, 1.06, 16, 1, true, -PI / 2, PI), '#B9C2CE', [PX, -2.0, PZ - 0.04]); pon(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16), OSCURO, [PX, ALTO + 0.04, PZ - 0.14]);
  pon(torno([[0, 0], [0.12, 0], [0.12, 0.2], [0.2, 0.2], [0.2, 0.27], [0.12, 0.27], [0.12, 0.52], [0.2, 0.52], [0.2, 0.59], [0.1, 0.59], [0.1, 0.72], [0, 0.72]], 18).rotateX(-PI / 2), '#8A93A3', [PX, ALTO, PZ - 0.14]);
  for (const [y, s] of [[0.38, -1], [0.38, 1]]) { pon(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8).rotateZ(PI / 2), OSCURO, [PX + s * 0.2, ALTO + y, PZ - 0.14]); pon(new THREE.TorusGeometry(0.12, 0.022, 6, 18).rotateY(PI / 2), TONO.naranjo, [PX + s * 0.31, ALTO + y, PZ - 0.14]); }
  P.push(...caneria([[PX, ALTO + 0.7, PZ - 0.14], [PX, -0.1, PZ - 0.16], [PX + 0.06, 0.42, 0.5], [PX + 0.34, 0.6, 0.34]]));
  K.malla(unir([...P, ...vetas]), { brillo: true, padre: g });
  quieta(K.sombras([[PX, ALTO + 0.02, PZ - 0.16, 0.36, 0.26], [TX, ALTO + 0.02, 0.02, 1.6, 0.7]], g));
  const t0 = turbinaVapor(K, g, ALTO, tl), sube1 = velo(tl, { n: LIVIANO ? 8 : 12, x: PX, y: -2.5, z: PZ + 0.08, ancho: 0.03, hondo: 0.01, alto: 1.0, r: 0.075, crece: 0.3, opacidad: 0.95, rapidez: 0.7, padre: g });
  return { giro: t0.giro, mover(t, corre) { sube1.vivir(t, corre ? 1 : 0); t0.vapor(t, corre); }, salir: K.dispose };
}
/** Cada una recibe la app y su grupo, y entrega { giro(ángulo), mover(reloj, corre), salir() } */
export const DE = { hidro, eolica, termica, nuclear, geotermica };

/* ---------- el generador, igual para todas: correa, imán, bobinas, medidor y cables ---------- */
const DX = -0.04, MESA = -2.35, ZI = 0.15; // dónde está el imán, la altura del mesón y el plano de las bobinas
// correa cerrada que abraza las dos poleas
class Correa extends THREE.Curve {
  constructor(xa, ra, xb, rb, y, z) {
    super(); const D = xb - xa, b = Math.asin((ra - rb) / D), a0 = PI / 2 - b; // ángulo donde la correa se despega de las poleas
    Object.assign(this, { xa, ra, xb, rb, y, z, a0 }); this.recta = Math.sqrt(D * D - (ra - rb) ** 2);
    this.partes = [this.recta, 2 * a0 * rb, this.recta, 2 * (PI - a0) * ra]; this.total = this.partes.reduce((s, x) => s + x, 0);
  }
  getPoint(u, p = new THREE.Vector3()) {
    let s = (u % 1) * this.total, k = 0; while (k < 3 && s > this.partes[k]) s -= this.partes[k++];
    const f = s / this.partes[k], en = (x, r, a) => [x + r * Math.cos(a), this.y + r * Math.sin(a)], { xa, ra, xb, rb, a0 } = this, une = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const [x, y] = k === 0 ? une(en(xa, ra, a0), en(xb, rb, a0)) : k === 1 ? en(xb, rb, a0 - 2 * a0 * f) : k === 2 ? une(en(xb, rb, -a0), en(xa, ra, -a0)) : en(xa, ra, -a0 - 2 * (PI - a0) * f);
    return p.set(x, y, this.z);
  }
}
const cable = (puntos) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), puntos.length * 7, 0.045, LIVIANO ? 5 : 8);
/** { iman, aguja }: los dos grupos que giran. MEDIDOR en (4,4, 1,35) y ampolleta en (4,4, −2,05), que pone la escena */
export function generador(K, g) {
  const P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), CABLE = '#66789A';
  // carretes de las bobinas, cada uno sobre su pie
  for (const x of [-1.49, 1.41]) {
    for (const s of [-1, 1]) pon(new THREE.TorusGeometry(0.76, 0.045, 6, LIVIANO ? 26 : 40), OSCURO, [x + s * 0.37, EY, ZI], [0, PI / 2, 0]);
    pon(bloque(0.86, 0.09, 0.62, 0.025), OSCURO, [x, MESA + 0.045, ZI]); pon(bloque(0.3, 1.24, 0.3, 0.03), '#6B7688', [x, MESA + 0.65, ZI]); pon(bloque(0.84, 0.1, 0.4, 0.03), '#6B7688', [x, EY - 0.85, ZI]);
  }
  // pie del imán, por detrás
  pon(bloque(0.16, 1.95, 0.14, 0.03), '#6B7688', [DX, MESA + 0.98, -0.5]); pon(bloque(0.34, 0.34, 0.2, 0.05), OSCURO, [DX, EY, -0.5]); pon(bloque(0.6, 0.08, 0.4, 0.02), OSCURO, [DX, MESA + 0.04, -0.5]);
  pon(new THREE.TubeGeometry(new Correa(TX, POLEA.rueda, DX, POLEA.iman, EY, ZP), LIVIANO ? 60 : 110, 0.035, 6, true), '#7D6550');
  // medidor: marco, carátula y marcas (la del medio es el cero)
  pon(bloque(2.6, 1.8, 0.26, 0.07), '#4C586C', [4.4, 1.35, 0.03]); pon(bloque(2.36, 1.56, 0.06, 0.02), '#F6F4EE', [4.4, 1.35, 0.15]);
  for (let i = -10; i <= 10; i++) { const a = i * 0.09, mayor = i % 5 === 0, l = mayor ? 0.2 : 0.1; pon(bloque(i ? (mayor ? 0.05 : 0.025) : 0.07, l, 0.02, 0), '#46536A', [4.4 + (1.12 - l / 2) * Math.sin(a), 0.8 + (1.12 - l / 2) * Math.cos(a), 0.185], [0, 0, -a]); }
  for (const s of [-1, 1]) { pon(tubo([[4.4 + s * 0.95, MESA, -0.12, 0.055], [4.4 + s * 0.95, 0.5, -0.12, 0.055]], 8, 1), '#6B7688'); pon(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 16), OSCURO, [4.4 + s * 0.95, MESA + 0.03, -0.12]); pon(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12).rotateZ(PI / 2), TONO.naranjo, [4.4 + s * 1.34, 1.35, 0.03]); }
  pon(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 24), '#3A4558', [4.4, MESA + 0.15, ZI]); // portalámparas
  // el circuito, cerrado: las dos bobinas en fila, la ampolleta, y el medidor conectado a sus dos lados
  pon(cable([[-1.49, 0.42, ZI], [-1.49, 1.35, ZI], [0.4, 1.35, ZI], [2.72, 1.35, 0.03], [3.06, 1.35, 0.03]]), CABLE);
  pon(cable([[2.55, 1.35, 0.06], [2.55, 0.2, 0.06], [2.55, MESA + 0.12, 0.12], [3.3, MESA + 0.06, ZI], [4.1, MESA + 0.1, ZI]]), CABLE);
  pon(cable([[-1.3, MESA + 0.05, ZI + 0.2], [-0.05, MESA + 0.05, ZI + 0.42], [1.2, MESA + 0.05, ZI + 0.2]]), CABLE);
  pon(cable([[1.6, MESA + 0.05, -0.1], [2.6, MESA + 0.05, -0.62], [4.6, MESA + 0.05, -0.7], [5.72, MESA + 0.06, -0.3], [5.86, -0.6, -0.05], [5.86, 1.1, 0.03], [5.74, 1.35, 0.03]]), CABLE);
  pon(cable([[4.7, MESA + 0.1, ZI], [5.3, MESA + 0.05, 0.08], [5.8, MESA + 0.1, -0.2]]), CABLE);
  pon(new THREE.SphereGeometry(0.075, 12, 8), CABLE, [2.55, 1.35, 0.05]);
  K.malla(unir(P), { brillo: true, padre: g });
  const vueltas = []; for (const x of [-1.49, 1.41]) for (let i = -2; i <= 2; i++) vueltas.push({ geo: new THREE.TorusGeometry(0.75, 0.072, LIVIANO ? 6 : 9, LIVIANO ? 26 : 44), tono: '#C87A4A', en: [x + i * 0.13, EY, ZI], giro: [0, PI / 2, 0] });
  K.malla(unir(vueltas), { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.65, roughness: 0.3 })), padre: g });
  // imán: mitad norte y mitad sur, con su eje y su polea
  const iman = new THREE.Group(); iman.position.set(DX, EY, ZI); g.add(iman);
  K.malla(unir([{ geo: bloque(0.9, 0.55, 0.4, 0.05), tono: '#C8323C', en: [0.45, 0, 0] }, { geo: bloque(0.9, 0.55, 0.4, 0.05), tono: '#2B6FE0', en: [-0.45, 0, 0] }, { geo: disco(0.13, 0.46, 16), tono: CLARO }, ejeZ(0.07, ZP - ZI - 0.12, 0), ...polea(POLEA.iman, ZP - ZI)]), { brillo: true, padre: iman });
  const aguja = new THREE.Group(); aguja.position.set(4.4, 0.8, 0.22); g.add(aguja);
  K.malla(unir([{ geo: new THREE.CylinderGeometry(0.012, 0.045, 1.0, 6), tono: '#C8323C', en: [0, 0.5, 0] }, { geo: disco(0.12, 0.08, 18), tono: '#3A4558' }]), { brillo: true, padre: aguja });
  return { iman, aguja, apoyos: [[-1.49, ZI, 0.6, 0.45], [1.41, ZI, 0.6, 0.45], [DX, -0.5, 0.42, 0.3], [4.4, ZI, 0.5, 0.42], [3.45, -0.12, 0.24, 0.22], [5.35, -0.12, 0.24, 0.22]], mesa: MESA };
}
