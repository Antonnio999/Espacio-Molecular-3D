// Arte 3D (1.4.1): lo que comparten todas las escenas para verse como una misma maqueta.
//   - MATERIAL: color y acabado de cada material del mundo (madera, tierra, metal…), iguales en las 6 paletas.
//   - Orilla: donde un objeto se curva y se pierde de vista, su color se acerca al de la orilla de la paleta. Así la silueta se
//     distingue del fondo en las 6 (el carbono, casi negro, no se pierde en Noche). Color y fuerza son dos valores compartidos por
//     todos los materiales: cambiar de paleta es cambiar esos dos números.
//   - PERFILES de las piezas torneadas y azar con semilla (lo que se arma por código sale siempre igual).
// La prueba tools/pruebas/arte3d.mjs revisa todo esto sin navegador.
import * as THREE from 'three';

/* ---------- azar repetible (mulberry32) ---------- */
export function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- materiales: [tono, rugosidad, metal, reflejo del ambiente] ---------- */
export const MATERIAL = {
  metal: ['#8A93A3', 0.42, 0.65, 1.1], metalOscuro: ['#4A5568', 0.5, 0.4, 1],
  madera: ['#B97F43', 0.75, 0, 0.6], tierra: ['#C2A878', 1, 0, 1], costra: ['#E9E4D8', 0.8, 0, 1],
  roca: ['#9C7E66', 1, 0, 1], pasto: ['#5E9A48', 0.95, 0, 1], arbol: ['#2F7A45', 0.95, 0, 1],
  hormigon: ['#A9A69D', 0.9, 0, 1], carbon: ['#2A2D33', 0.85, 0, 1], aguaPaisaje: ['#2E86C8', 0.12, 0, 1], cristal: ['#F5F7FA', 0.25, 0, 1],
};
export function acabado(nombre, tono) {
  const [base, roughness, metalness, envMapIntensity] = MATERIAL[nombre];
  return { color: tono || base, roughness, metalness, envMapIntensity };
}

/* ---------- orilla ---------- */
const ORILLA = { tono: { value: new THREE.Color() }, objetos: { value: 0 }, atomos: { value: 0 }, no: { value: 0 } };
export function ponerOrilla({ tono, objetos, atomos }) {
  ORILLA.tono.value.set(tono); ORILLA.objetos.value = objetos; ORILLA.atomos.value = atomos;
}
// Se mezcla al final, con el color ya ajustado a la pantalla. Solo en lo curvo: una cara plana vista de lado se teñiría entera y el
// techo de una caja quedaría más oscuro que su frente (en lo plano la normal no cambia de un punto al de al lado). Lo que brilla por
// sí mismo (el Sol, una brasa) casi no la lleva.
const CUENTA = `{
  #if __VERSION__ >= 300
    float curva = min(1.0, length(fwidth(normal)) * 600.0);
  #else
    float curva = 0.0; // navegador antiguo: sin orilla
  #endif
  float ceja = curva * pow(1.0 - min(1.0, abs(dot(normal, normalize(vViewPosition)))), 3.0);
  float brasa = min(1.0, max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uOrilla, ceja * uOrillaF * (1.0 - brasa));
}
#include <colorspace_fragment>`;
// quién la lleva: material.userData.orilla = 'atomos' (suave, y nada en las paletas claras: su color no se toca) o 'no'
export function orillar(sh, material) {
  sh.uniforms.uOrilla = ORILLA.tono;
  sh.uniforms.uOrillaF = ORILLA[material.userData.orilla] || ORILLA.objetos;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uOrilla;\nuniform float uOrillaF;')
    .replace('#include <colorspace_fragment>', CUENTA);
}
export const deAtomo = (material) => { material.userData.orilla = 'atomos'; return material; };
export const sinOrilla = (material) => { material.userData.orilla = 'no'; return material; };
// Va en la clase y no en cada material: la llevan todos los de la app sin nombrarlos uno por uno y, como la función es la misma,
// no se prepara ningún programa de dibujo de más (la app los guarda para siempre)
THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (sh) { orillar(sh, this); };

/* ---------- vidrio ---------- */
// Se ve por su orilla y por sus brillos, no por estar pintado: casi nada al centro (deja ver lo de adentro) y marcado donde la
// pared se curva, con el tono de la orilla de la paleta. Va en dos pasadas, la pared de atrás antes que el líquido y la de
// adelante después: three.js también las sabe hacer solo, pero para eso revisa el programa de dibujo dos veces por cuadro.
// opacity sigue siendo la perilla de cada escena: 0,22 da 0,10 al centro y 0,75 en la orilla.
const CUENTA_VIDRIO = `{
  float ceja = pow(1.0 - min(1.0, abs(dot(normal, normalize(vViewPosition)))), 2.2);
  vec3 luces = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float luz = min(1.0, max(luces.r, max(luces.g, luces.b)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uOrilla, ceja * min(1.0, uOrillaF * 1.25));
  gl_FragColor.a = min(1.0, opacity * mix(0.45, 3.4, ceja) + min(1.0, opacity * 4.5) * luz * luz * (1.0 - ceja));
}
#include <colorspace_fragment>`;
function programaVidrio(sh) { orillar(sh, this); sh.fragmentShader = sh.fragmentShader.replace(CUENTA, CUENTA_VIDRIO); }
const claveVidrio = () => 'vidrio';
const ATRAS = new WeakMap(); // material de adelante → el de atrás
export function vidrio({ tono = '#E6F1FB', opacidad = 0.22 } = {}) {
  const hacer = (side, opacity) => Object.assign(new THREE.MeshStandardMaterial({ color: tono, transparent: true, opacity, roughness: 0.06, metalness: 0, depthWrite: false, envMapIntensity: 1.8, side }),
    { onBeforeCompile: programaVidrio, customProgramCacheKey: claveVidrio });
  const adelante = hacer(THREE.FrontSide, opacidad), atras = hacer(THREE.BackSide, opacidad);
  ATRAS.set(adelante, atras);
  adelante.addEventListener('dispose', () => atras.dispose()); // se sueltan juntos
  return adelante;
}
// la pasada de atrás de una pieza de vidrio: una hija que la sigue en todo y no se toca
export function conFondo(pieza) {
  const m = pieza.material, atras = ATRAS.get(m);
  if (!atras) return pieza;
  const b = new THREE.Mesh(pieza.geometry, atras);
  b.renderOrder = -1; b.raycast = () => {}; b.userData.derivado = true;
  b.onBeforeRender = () => { atras.opacity = m.opacity * 0.7; };
  pieza.add(b);
  return pieza;
}

/* ---------- perfiles torneados (radio, altura) ---------- */
// cada uno sube por fuera, da la vuelta en el borde y baja por dentro hasta el centro del fondo. r: radio, a: alto, g: grosor, f: fondo
export const PERFILES = {
  vaso: (r, a, g, f) => [[0, 0], [r * 0.62, 0], [r - 0.28, 0.03], [r - 0.07, 0.16], [r, 0.42], [r, a - 0.25], [r + 0.07, a - 0.1], [r + 0.09, a],
    [r - g * 0.35, a + 0.02], [r - g, a - 0.12], [r - g, f + 0.5], [r - g - 0.1, f + 0.14], [r - g - 0.45, f], [0, f]],
  // Erlenmeyer: cuerpo cónico y cuello angosto
  matraz: (r, a, g, f) => { const c = r * 0.3; return [[0, 0], [r * 0.7, 0], [r - 0.22, 0.05], [r, 0.4], [c + 0.2, a * 0.62], [c, a * 0.7], [c, a - 0.22], [c + 0.12, a - 0.07], [c + 0.15, a],
    [c - g * 0.35, a + 0.02], [c - g, a - 0.2], [c - g, a * 0.7], [c + 0.2 - g, a * 0.62], [r - g, f + 0.45], [r - g - 0.25, f + 0.06], [r * 0.7, f], [0, f]]; },
  // probeta: angosta y alta, con pie ancho
  probeta: (r, a, g, f) => [[0, 0], [r + 1.1, 0], [r + 1.1, 0.3], [r + 0.55, 0.55], [r, 1.5], [r, a - 0.2], [r + 0.06, a - 0.08], [r + 0.08, a],
    [r - g * 0.35, a + 0.02], [r - g, a - 0.1], [r - g, f + 0.4], [r - g - 0.1, f + 0.08], [0, f]],
};
