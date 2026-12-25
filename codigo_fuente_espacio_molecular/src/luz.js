// Luz de la escena según la paleta (los números están en TEMA3D, src/temas.js): el ambiente que envuelve todo y las 4 luces de
// siempre. El ambiente es suave y el sol manda: por eso cada cara de un objeto tiene su propio tono y se nota el volumen.
// Al cambiar de paleta solo cambian colores e intensidades (no se prepara ningún programa de dibujo nuevo).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { tema3D } from './graficos.js';
import { ponerOrilla } from './arte3d.js';

const SOL = new THREE.Vector3(9, 15, 7), RELLENO = new THREE.Vector3(-10, 4, 0), EJE_Y = new THREE.Vector3(0, 1, 0);
// luz del ambiente que le llega a una cara que mira hacia arriba, con el ambiente entero (medida sobre la tabla periódica)
const AMBIENTE_ARRIBA = 1.72;

export function crearLuz(renderer, scene, camera, controls) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  let entorno = null, escala = 0;
  const hemi = new THREE.HemisphereLight();
  const sol = new THREE.DirectionalLight();
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
  sol.shadow.bias = -0.0006;
  const relleno = new THREE.DirectionalLight();
  // luz suave que sale de la cámara: así al girar nunca se mira una cara totalmente a oscuras
  const frontal = new THREE.DirectionalLight();
  scene.add(hemi, sol, sol.target, relleno, relleno.target, frontal, frontal.target);

  // hay un solo ambiente a la vez: al hacer el nuevo se suelta el anterior. (Esta versión de three no permite atenuarlo después:
  // se atenúan las luces de la sala con la que se fabrica.)
  function ambiente(k) {
    const sala = new RoomEnvironment();
    sala.traverse((o) => { if (o.isPointLight) o.intensity *= k; else if (o.material && o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(k); });
    const nuevo = pmrem.fromScene(sala, 0.04);
    sala.dispose();
    scene.environment = nuevo.texture;
    if (entorno) entorno.dispose();
    entorno = nuevo; escala = k;
  }
  const poner = (luz, [fuerza, tono]) => { luz.intensity = fuerza; luz.color.set(tono); };

  return {
    sol,
    // la paleta que está puesta
    aplicar() {
      const { luz, orilla } = tema3D();
      ponerOrilla(orilla);
      if (!entorno || luz.ambiente !== escala) ambiente(luz.ambiente);
      poner(sol, luz.sol); poner(relleno, luz.relleno); poner(frontal, luz.frontal); poner(hemi, luz.cielo);
      hemi.groundColor.set(luz.suelo);
    },
    // el ambiente vivía en la tarjeta de video: si el sistema se la quitó a la página, se hace de nuevo
    rehacer() { entorno = null; this.aplicar(); },
    // las tres luces acompañan el giro de la cámara: se ven igual de iluminadas las cosas por delante y por detrás
    seguir() {
      const giro = controls.getAzimuthalAngle(), t = controls.target;
      sol.position.copy(SOL).applyAxisAngle(EJE_Y, giro).add(t); sol.target.position.copy(t);
      relleno.position.copy(RELLENO).applyAxisAngle(EJE_Y, giro).add(t); relleno.target.position.copy(t);
      frontal.position.copy(camera.position); frontal.target.position.copy(t);
    },
    // De qué color hay que pintar una cara mate que mira hacia arriba para que se vea justo del color pedido (blanco → blanco):
    // la tabla periódica informa con sus colores, y ninguna paleta los puede teñir. env: su envMapIntensity; alto: seno de la altura de la cámara
    neutro(env, alto = 0.8) {
      const c = new THREE.Color(0, 0, 0), sumar = (luz, k) => { c.r += luz.color.r * luz.intensity * k; c.g += luz.color.g * luz.intensity * k; c.b += luz.color.b * luz.intensity * k; };
      sumar(sol, SOL.y / SOL.length()); sumar(relleno, RELLENO.y / RELLENO.length()); sumar(frontal, alto); sumar(hemi, 1);
      const a = AMBIENTE_ARRIBA * escala * env;
      return c.setRGB(Math.PI / (c.r + a), Math.PI / (c.g + a), Math.PI / (c.b + a), THREE.LinearSRGBColorSpace);
    },
  };
}
