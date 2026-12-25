// Las centrales del generador (OA 9): cómo se ven. Qué gira, con qué rapidez y cuándo corre el agua, el viento o el vapor lo decide
// generador.js: aquí nada se mueve solo. Con el imán quieto no cae agua, no sopla viento, no sale vapor y la rueda no gira.
// Todas entregan el giro en el mismo lugar: una polea en (TX, EY), detrás, que mueve la correa del generador.
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar } from '../../arte3d.js';
import { TONO, terreno, bloque, tubo, unir, arbol, rocas, ruido, crearPaisaje } from '../../paisaje.js';
import { copias } from '../../piezas.js';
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
export function hidro(app, g) {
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
