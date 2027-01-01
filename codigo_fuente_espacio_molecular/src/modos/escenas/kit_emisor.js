// Kit de 1.° medio (1.7.0) · Emisores: muchas partículas iguales en una sola malla. burbujas, humo, espuma, chispas, polvo, gotas y llama.
// Tope: 400 en el computador y 160 en el celular. En «Necesito calma» queda una pose fija, con la misma cantidad. Con la pizarra encendida, o
// cuando la escena entrega dt = 0, tampoco se mueve.
import * as THREE from 'three';
import { copias, torno } from '../../piezas.js';
import { azar as azarFijo } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';
import { menosMovimiento } from '../../ui.js';

export const TOPE = LIVIANO ? 160 : 400;
export const cuantas = (max, tope = TOPE) => Math.max(1, Math.min(tope, Math.round(max)));
const POSE = 7.3; // el instante que se ve en calma

const suave = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const bola = (n) => new THREE.SphereGeometry(1, LIVIANO ? n - 2 : n, LIVIANO ? 5 : 7);
// difusas y de frente a la cámara: humo y polvo
// borde: 1 le pone una orilla punteada (Alto contraste: ahí una nube difusa no se distingue)
const difuso = (tono, op, borde = 0) => new THREE.ShaderMaterial({
  uniforms: { uTono: { value: new THREE.Color(tono) }, uOp: { value: op }, uBorde: { value: borde } }, transparent: true, depthWrite: false,
  vertexShader: `attribute float aOp; varying float vOp; varying vec2 vP;
    void main(){ vOp = aOp; vP = position.xy; mat4 M = modelViewMatrix * instanceMatrix; vec4 c = M * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * length(M[0].xyz); gl_Position = projectionMatrix * c; }`,
  fragmentShader: `uniform vec3 uTono; uniform float uOp; uniform float uBorde; varying float vOp; varying vec2 vP;
    void main(){ float r = length(vP), a = 1.0 - smoothstep(0.2, 1.0, r); if (uBorde > 0.5) a = max(a * 0.45, step(0.76, r) * step(r, 0.92) * step(0.0, sin(atan(vP.y, vP.x) * 9.0)) * 1.6);
      gl_FragColor = vec4(uTono, min(1.0, a * vOp * uOp));
      #include <colorspace_fragment>
    }`,
});
// llamas: cada copia lleva su capa (0 por fuera, 1 por dentro) y su fase; los dos colores y el movimiento son de todas
const deLlama = () => new THREE.ShaderMaterial({
  uniforms: { uFuera: { value: new THREE.Color('#2458E6') }, uDentro: { value: new THREE.Color('#A9D4FF') }, uT: { value: POSE }, uVivo: { value: 1 }, uOp: { value: 0.92 } }, transparent: true, depthWrite: false,
  vertexShader: `attribute float aCapa; attribute float aFase; uniform float uT; uniform float uVivo; varying float vCapa; varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 p = position; float y = p.y, t = uT + aFase; vCapa = aCapa; vY = y;
      p.x += (sin(t * 8.0 + y * 6.0) * 0.10 + sin(t * 14.0 + y * 11.0) * 0.05) * y * uVivo; p.z += sin(t * 6.5 + y * 5.0) * 0.08 * y * uVivo;
      vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uFuera; uniform vec3 uDentro; uniform float uOp; varying float vCapa; varying float vY; varying vec3 vN; varying vec3 vV;
    void main(){ float f = abs(dot(normalize(vN), normalize(vV))); vec3 c = mix(uFuera, uDentro, clamp(vCapa * 0.85 + (1.0 - vCapa) * pow(f, 5.0) * 0.35, 0.0, 1.0));
      float a = mix(pow(f, 0.7), pow(f, 0.45), vCapa) * smoothstep(1.0, 0.72, vY) * smoothstep(0.0, 0.06, vY); gl_FragColor = vec4(c, a * uOp);
      #include <colorspace_fragment>
    }`,
});

// qué hace cada forma con el tiempo de vida f (0 a 1) de la partícula o: [x, y, z, tamaño, opacidad]
const FORMAS = {
  burbujas: { geo: () => bola(10), tono: '#FFFFFF', mat: { transparent: true, opacity: 0.6, roughness: 0.08, depthWrite: false }, r: 0.07, vida: 1.8, va: (o, f, c) => [o.x + 0.05 * Math.sin(f * 9 + o.va), c.alto * f, o.z, c.r * o.t * (0.45 + 0.75 * f)] },
  humo: { geo: () => new THREE.PlaneGeometry(2, 2), tono: '#4F5564', difuso: 0.6, r: 0.3, vida: 3, va: (o, f, c) => [o.x * (1 + f) + 0.13 * Math.sin(o.va + f * 5) * f, c.alto * f, o.z, c.r * o.t * (0.6 + 1.6 * f), suave(f, 0, 0.18) * (1 - f) ** 1.3] },
  polvo: { geo: () => new THREE.PlaneGeometry(2, 2), tono: '#A89478', difuso: 0.55, r: 0.12, vida: 6, va: (o, f, c) => [o.x + 0.3 * Math.sin(o.va + f * 6), c.alto * (o.f2 + 0.06 * Math.sin(f * 6.283)), o.z, c.r * o.t, 0.8] },
  espuma: { geo: () => bola(10), tono: '#FFFDF6', mat: { roughness: 0.55 }, r: 0.13, vida: 4, va: (o, f, c) => { const s = suave(f, 0, 0.35); return [o.x * (0.5 + 0.5 * s), c.alto * s * o.f2, o.z * (0.5 + 0.5 * s), c.r * o.t * (0.4 + 0.6 * s)]; } },
  chispas: { geo: () => new THREE.OctahedronGeometry(1, 0), tono: '#FFB52E', basico: true, r: 0.05, vida: 0.9, va: (o, f, c) => [o.x + Math.cos(o.va) * c.ancho * f, c.alto * (1.9 * f - 1.9 * f * f) * o.t, o.z + Math.sin(o.va) * c.ancho * f, c.r * o.t * (1 - f)] },
  gotas: { geo: () => bola(9), tono: '#8FC4EE', mat: { transparent: true, opacity: 0.9, roughness: 0.05 }, r: 0.07, vida: 1.6, va: (o, f, c) => [o.x, c.alto * (1 - f * f), o.z, c.r * o.t] },
  llama: { geo: () => torno([[0, 0], [0.4, 0.13], [0.45, 0.33], [0.36, 0.56], [0.23, 0.75], [0.1, 0.91], [0, 1]], LIVIANO ? 6 : 8), llama: true }, // muchas y chicas: con siete puntos de perfil ya se ven redondas
};
export const NOMBRES = Object.keys(FORMAS);

/** emisor(tl, { forma, max }) → { malla, n, vivir(dt, fuerza), … }. La base va en x, y, z; alto y ancho: hasta dónde llega.
 *  camino(o, f, cfg): otro recorrido para esa forma, con f de 0 a 1 → [x, y, z, tamaño, opacidad].
 *  Para la llama, lugares: [[x, z, giro], …]; cada lugar lleva dos copias (por fuera y por dentro). llama(m) la cambia: { alto, puntas, fuera, dentro } */
export function emisor(tl, { forma = 'burbujas', max = 60, x = 0, y = 0, z = 0, ancho = 0.8, hondo = ancho, alto = 1.5, r, tono, semilla = 5, lugares = null, camino = null, borde = false, padre = tl.raiz } = {}) {
  const F = FORMAS[forma], n = F.llama ? cuantas(lugares.length * 2) : cuantas(max), geo = F.geo(), q = azarFijo(semilla);
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g);
  const op = F.difuso ? new THREE.InstancedBufferAttribute(new Float32Array(n), 1) : null;
  if (op) geo.setAttribute('aOp', op);
  let mat;
  if (F.llama) {
    mat = deLlama(); geo.setAttribute('aCapa', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i % 2), 1)); geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i >> 1) * 1.7), 1));
  } else mat = F.difuso ? difuso(tono || F.tono, F.difuso, borde ? 1 : 0) : F.basico ? new THREE.MeshBasicMaterial({ color: tono || F.tono }) : new THREE.MeshStandardMaterial({ color: tono || F.tono, ...F.mat });
  const c = copias(tl.guardar, geo, tl.guardar(mat), n, g); c.malla.renderOrder = F.llama ? 5 : 4; c.malla.userData.decorado = true;
  const cfg = { alto, ancho, r: r || F.r }, P = Array.from({ length: n }, (_, i) => { const a = q() * 6.283, R = Math.sqrt(q()); return { x: Math.cos(a) * R * ancho, z: Math.sin(a) * R * hondo, f: camino ? (i * 0.618034 + q() * 0.02) % 1 : (i + q() * 0.6) / n, /* con recorrido propio, repartidas parejo aunque se vean pocas */ f2: q(), t: 0.7 + 0.6 * q(), v: 0.8 + 0.4 * q(), va: a }; });
  let t = POSE, L = { alto: 1, puntas: 0, ancho: 1 };
  const copiasDe = F.llama ? Array.from({ length: n }, (_, i) => { const o = new THREE.Object3D(), [lx, lz, a = 0] = lugares[i >> 1]; o.position.set(lx, i % 2 ? 0.01 : 0, lz); o.rotation.y = a; return o; }) : null;
  const E = {
    g, malla: c.malla, n, forma, mat,
    get reloj() { return t; },
    /** dt: lo que pasó para la escena · fuerza 0–1: cuántas se ven (en la llama, cuán grande es) */
    vivir(dt = 0, fuerza = 1) {
      if (menosMovimiento()) t = POSE; else t += dt;
      if (F.llama) {
        mat.uniforms.uT.value = t; mat.uniforms.uVivo.value = menosMovimiento() ? 0 : 1; // en calma, además, sin inclinarse
        copiasDe.forEach((o, i) => {
          const des = 1 + L.puntas * 0.5 * ((((i >> 1) * 7) % 5) / 2 - 1), w = cfg.r * fuerza * L.ancho * (i % 2 ? 0.55 : 1); // puntas: unas más altas que otras
          o.visible = fuerza > 0.02; o.scale.set(w, cfg.alto * L.alto * fuerza * des * (i % 2 ? 0.62 : 1), w);
        });
        c.seguir(copiasDe);
        return;
      }
      const usa = n * Math.min(1, fuerza), opaca = (i, v) => { v = Math.fround(v); if (op && op.array[i] !== v) { op.array[i] = v; op.needsUpdate = true; } }; // solo si cambió: reescribir lo mismo no deja descansar a la escena
      c.poner((i) => {
        if (fuerza < 0.02 || i >= usa) { opaca(i, 0); return null; }
        const o = P[i], v = (camino || F.va)(o, ((t / F.vida) * o.v + o.f) % 1, cfg); opaca(i, v[4]);
        return v;
      });
    },
    llama({ alto: a = L.alto, puntas = L.puntas, ancho: w = L.ancho, fuera, dentro }) { L = { alto: a, puntas, ancho: w }; if (fuera) mat.uniforms.uFuera.value.copy(fuera); if (dentro) mat.uniforms.uDentro.value.copy(dentro); },
  };
  if (F.llama) cfg.r = r || 0.2;
  E.vivir(0, F.llama ? 1 : 0);
  return E;
}
