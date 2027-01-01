// Kit de 1.° medio (1.7.0) · Base de los mini-dioramas y regla de las capas.
// Una escena abre con dos cosas: el fenómeno y su medida. Lo primero que hace la persona suma la lupa (las partículas) y el paso siguiente, la
// ecuación. «Ver todo junto» muestra las tres de una vez y se recuerda mientras la app está abierta.
import * as THREE from 'three';
import { cajita, juntarTonos, sombras } from '../../piezas.js';
import { interruptor } from '../../ui.js';
import { temaActual } from '../../graficos.js';
import { sesion } from '../../sesion.js';

/** Base recortada como maqueta: tierra o mueble por debajo, cubierta y canto a la vista. Origen: el centro de la cubierta.
 *  capas: [[grosor, '#color'], …] de arriba abajo. apoyos: sombras de contacto, como en piezas.js. Devuelve el grupo y sus 3 lugares */
export function diorama(tl, { ancho = 7, fondo = 3.6, capas = [[0.22, '#D9C3A0'], [0.5, '#8C97A8']], borde = 0.1, x = 0, y = 0, z = 0, apoyos = [], padre = tl.raiz } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g);
  let piso = 0;
  const partes = capas.map(([alto, tono], i) => {
    const e = i * borde, q = [cajita(ancho - 2 * e, alto, fondo - 2 * e, Math.min(0.09, alto * 0.35)), [0, piso - alto / 2, 0]]; // cada capa un poco más angosta: se ve el canto
    piso -= alto; return [q, tono];
  });
  const base = tl.malla(tl.guardar(juntarTonos(partes)), tl.mat({ vertexColors: true, roughness: 0.62 }), 0, 0, 0, g);
  if (apoyos.length) sombras(tl, 0, apoyos, g);
  const ancla = (ax, ay, az) => { const a = new THREE.Object3D(); a.position.set(ax, ay, az); g.add(a); return a; };
  return { g, base, alto: -piso, anclas: { fenomeno: ancla(0, 0, 0), lupa: ancla(ancho / 2 + 0.6, 2.4, 0), medidores: ancla(-ancho / 2 + 0.9, 0, fondo / 2 - 0.7) } };
}

/** Colores de una pieza que se ve como «ventana» o carátula, según el tema de la app */
export const FONDOS = { claro: ['#F6F9FF', '#2B3B57'], noche: ['#17233C', '#A9C4FF'], pizarra: ['#21463A', '#E9F1DA'], papel: ['#FFFAEF', '#4A3826'], contraste: ['#000000', '#FFFFFF'], daltonismo: ['#F6F9FF', '#2B3B57'] };
export const fondoDe = () => FONDOS[temaActual()] || FONDOS.claro;

const CLAVE = 'kit-todo-junto';
/** La regla de las capas, sin dibujar nada (la prueba kit1m.mjs la recorre). alCambiar({ lupa, ecuacion, nivel }) */
export function crearCapas({ capas = 3, alCambiar = () => {}, memoria = sesion } = {}) {
  let paso = 0, todo = !!memoria.leer(CLAVE, false), antes = '';
  const nivel = () => (todo ? capas : Math.min(capas, 2 + Math.max(0, paso - 1)));
  const ver = () => ({ lupa: todo || paso > 0, ecuacion: capas > 2 && (todo || paso > 1), nivel: todo ? capas : paso > 1 ? capas : 2 });
  const avisar = () => { const v = ver(), k = JSON.stringify(v); if (k !== antes) { antes = k; alCambiar(v); } };
  return {
    ver, avisar,
    get paso() { return paso; }, get todo() { return todo; }, nivel,
    /** la persona hizo algo: 1 suma la lupa, 2 suma la ecuación. Nunca retrocede sola */
    avanzar(hasta = paso + 1) { paso = Math.max(paso, Math.min(2, hasta)); avisar(); },
    volver() { paso = 0; avisar(); },
    ponerTodo(si) { todo = !!si; memoria.guardar(CLAVE, todo); avisar(); },
  };
}
/** El botón de esa regla */
export const botonCapas = (capas, que = 'la cocina') => interruptor('Ver todo junto', capas.todo, (v) => capas.ponerTodo(v), `Muestra a la vez ${que}, las partículas y la ecuación`);
