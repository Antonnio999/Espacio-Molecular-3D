// Transferencia de calor → Comparar: una olla sobre la llama muestra las tres formas a la vez.
// La cuchara (conducción), el agua (convección) y la mano al costado (radiación).
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { h, seccion, boton, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { FORMAS as OBJETOS, LEN } from './calor.js';
import { fuegoEnCapas, mesa, tripode, vasoPrecipitado, bolitasSueltas, juntar, cajita, torno, matMetal, enLiquido, ORDEN_DENTRO } from '../../piezas.js';
import { cajaDe, v3 } from './taller.js';

const FRIO = new THREE.Color('#2B6FE0'), CALIENTE = new THREE.Color('#E5484D');
const CASOS = [
  { id: 'cond', boton: 'La cuchara', tipo: 'Conducción', como: 'las partículas empujan a sus vecinas', materia: 'Sí', en: [3.9, 2.7] },
  { id: 'conv', boton: 'El agua', tipo: 'Convección', como: 'el material caliente se mueve', materia: 'Sí, líquido o gas', en: [-0.4, 1.45] },
  { id: 'rad', boton: 'La mano', tipo: 'Radiación', como: 'viaja como ondas, sin tocar', materia: 'No', en: [-4.1, -0.45] },
];

export function compararCalor(app, fin) {
  return (tl, zona) => {
    const st = { caso: null, t: 0 };
    const vistos = new Set();

    // mesón, quemador de gas y olla de vidrio sobre su soporte
    const SUELO = -3, FONDO = -1.62;
    mesa(tl, { ancho: 11.4, fondo: 4.6, alto: 0.3, x: -0.3, y: SUELO, apoyos: [[0.3, 0, 1.7]] });
    tl.malla(tl.guardar(juntar([[torno([[0, 0], [0.95, 0], [1, 0.05], [0.95, 0.12], [0.5, 0.18], [0.46, 0.3], [0.72, 0.34], [0.74, 0.44], [0.66, 0.5], [0, 0.52]])], [new THREE.CylinderGeometry(0.07, 0.07, 1.5, 10), [-1.3, 0.12, -0.5], [0, 0.4, Math.PI / 2]]])), matMetal(tl, 'metal', '#3A4252'), 0, SUELO, 0);
    tripode(tl, { y: SUELO, r: 1.75, alto: FONDO - SUELO, rejilla: false });
    const ancha = new THREE.Group(); ancha.position.set(0, SUELO + 0.5, 0); ancha.scale.set(1.75, 1, 1.75); tl.raiz.add(ancha); // la llama se abre bajo la olla
    const fuego = fuegoEnCapas(tl, ['#2F6BFF', '#6FA8FF', '#BFE0FF'], { escala: 0.56, padre: ancha });
    const olla = vasoPrecipitado(tl, { r: 2.2, alto: 2.45, y: FONDO, rayas: false, pico: null, opacidad: 0.3 });
    olla.liq.nivel(2.02); olla.liq.malla.visible = true;
    const aro = new THREE.TorusGeometry(2.25, 0.06, 10, 48);
    tl.malla(tl.guardar(juntar([[aro, [0, 2.4, 0], [Math.PI / 2, 0, 0]], [cajita(1.5, 0.2, 0.44, 0.08), [-2.98, 2.26, 0]], [cajita(0.14, 0.5, 0.5, 0.05), [-2.26, 2.2, 0]]])), matMetal(tl, 'metal', '#AEB6C2'), 0, FONDO, 0);

    // cuchara de metal apoyada en el borde
    const punta = v3(0.75, -1.15, 0.4), codo = v3(3.05, 2.05, 0.4);
    const eje = codo.clone().sub(punta), lado = v3(-eje.y, eje.x, 0).normalize();
    const cuchara = tl.malla(tl.guardar(OBJETOS.cuchara()), tl.mat({ color: '#C9CED6', metalness: 0.9, roughness: 0.2 }), 0, 0, 0);
    cuchara.scale.setScalar(0.82); cuchara.quaternion.setFromUnitVectors(v3(0, 1, 0), eje.clone().normalize());
    cuchara.position.copy(codo).addScaledVector(eje.clone().normalize(), -0.82 * LEN);
    const matVecinas = tl.basico({ color: '#FFFFFF', transparent: true }), vecinas = bolitasSueltas(tl, 13, matVecinas); vecinas.malla.renderOrder = 5;

    // agua que circula en dos remolinos: sube por el centro y baja por las paredes
    const agua_ = tl.basico({ color: '#FFFFFF', transparent: true });
    const nube = new THREE.InstancedMesh(tl.guardar(new THREE.SphereGeometry(0.11, LIVIANO ? 9 : 12, LIVIANO ? 6 : 9)), enLiquido(agua_), 56);
    tl.raiz.add(nube); tl.guardar(nube); nube.renderOrder = ORDEN_DENTRO; nube.frustumCulled = false;

    // mano abierta al costado, con la palma hacia la llama
    const piel = tl.mat({ color: '#E3A983', roughness: 0.65, transparent: true });
    const mano = new THREE.Group(); mano.position.set(-4.25, -2.2, 0.2); mano.rotation.y = -1; tl.raiz.add(mano); // girada para que se vean los dedos
    const dedo = (r, largo, x, y, z, giro = 0) => [new THREE.CapsuleGeometry(r, largo, 5, 12), [x, y, z], [0, 0, giro]];
    tl.malla(tl.guardar(juntar([[cajita(0.38, 1.0, 0.94, 0.17), [0, -0.1, 0]], ...[-0.34, -0.115, 0.115, 0.34].map((z, i) => dedo(0.108, [0.5, 0.64, 0.6, 0.46][i], 0, 0.62, z)), dedo(0.13, 0.42, 0.2, 0.12, 0.5, -0.6), dedo(0.27, 0.5, -0.02, -0.8, 0)])), piel, 0, 0, 0, mano);

    // ondas desde la llama hasta la mano
    const onda = tl.basico({ color: '#FF8A1F', transparent: true });
    const ondas = bolitasSueltas(tl, 45, onda); ondas.malla.renderOrder = 5;

    // rótulos de cada caso (aparecen al elegirlo) y zonas para tocar la escena
    const rotulos = CASOS.map(c => { const s = tl.cartel(`${c.tipo}: ${c.boton.toLowerCase()}`, 0.46, c.en[0], c.en[1], 0.8); s.visible = false; return s; });
    const invisible = tl.basico({ transparent: true, opacity: 0, depthWrite: false });
    const toques = [
      tl.caja(2.2, 2.4, 1, invisible, 2.7, 1.6, 0.4),
      tl.caja(3.6, 1.9, 2.6, invisible, -0.3, -0.55, 0),
      tl.caja(1.3, 2.6, 1.3, invisible, -4.25, -2, 0.2),
    ];

    const filas = CASOS.map(c => h('tr', { class: 'tocable', onclick: () => elegir(c.id) }, h('td', {}, h('b', {}, c.tipo), h('br'), c.boton.toLowerCase()), h('td', {}, c.como), h('td', {}, c.materia)));
    const sel = segmentado(CASOS.map(c => [c.id, c.boton]), null, elegir);
    function elegir(id) {
      st.caso = id; sel.poner(id); vistos.add(id);
      const c = CASOS.find(x => x.id === id);
      filas.forEach((f, i) => f.classList.toggle('sel', CASOS[i].id === id));
      rotulos.forEach((r, i) => { r.visible = CASOS[i].id === id; });
      const sigue = vistos.size === 3 ? ' Cuando quiera, apriete <b>Clasificar 4 casos</b>.' : '';
      fin.decir(`<b>${c.tipo}</b> (${c.boton.toLowerCase()}): ${c.como}. ¿Necesita materia? <b>${c.materia}</b>.${sigue}`);
    }
    zona.append(
      texto('Al calentar una olla, el calor viaja de las <b>tres maneras a la vez</b>.'),
      sel,
      h('div', { class: 'acciones' }, boton('Clasificar 4 casos', () => { fin.quitar(); fin.preguntar('c1'); })),
      seccion('Las tres formas', h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'En la escena'), h('th', {}, 'Cómo viaja'), h('th', {}, '¿Materia?'))), h('tbody', {}, ...filas))));
    fin.decir('El calor de la llama viaja de tres maneras. Toque <b>La cuchara</b>, <b>El agua</b> o <b>La mano</b>.');

    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    const cual = (ray) => { const hit = ray.intersectObjects(toques, false)[0]; return hit ? CASOS[toques.indexOf(hit.object)].id : null; };
    return {
      caja: () => cajaDe(-5.6, -3.3, 5.4, 3.1, 2),
      alPasar: (ray) => !!cual(ray),
      alTocar(ray) { const id = cual(ray); if (id) elegir(id); },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        st.t += dt;
        const ver = (id) => (!st.caso || st.caso === id ? 1 : 0.18); // lo que no se está mirando queda tenue
        fuego.vivir(st.t, 1);
        // conducción: vibran más junto al agua caliente y el empujón avanza hacia el mango
        vecinas.bolas.forEach((b, i) => {
          const k = i / 12, calor = 1 - k * 0.75, pulso = Math.max(0, Math.sin(st.t * 3.2 - k * 7)), a = (0.04 + 0.1 * calor) * (0.7 + 0.6 * pulso);
          b.position.copy(punta).addScaledVector(eje, 0.12 + k * 0.88).addScaledVector(lado, Math.sin(st.t * 17 + k * 40) * a);
          b.position.z = 0.55 + Math.cos(st.t * 13 + k * 31) * a * 0.5;
          b.scale.setScalar(0.13); vecinas.malla.setColorAt(i, col.copy(FRIO).lerp(CALIENTE, Math.min(1, calor * (0.8 + 0.4 * pulso))));
        });
        vecinas.seguir(); vecinas.malla.instanceColor.needsUpdate = true; matVecinas.opacity = ver('cond');
        // convección
        for (let i = 0; i < 56; i++) {
          const der = i % 2, f = (st.t * 0.14 + Math.floor(i / 2) / 28) % 1, a = f * Math.PI * 2, r = i % 4 < 2 ? 1 : 0.62;
          const cx = der ? 1.02 : -1.02, x = cx + (der ? -1 : 1) * Math.cos(a) * 0.86 * r, y = -0.6 + Math.sin(a) * 0.78 * r;
          m4.makeTranslation(x, y, -0.25 + Math.sin(i * 7.3) * 0.45); nube.setMatrixAt(i, m4); // por detrás de la cuchara
          nube.setColorAt(i, col.copy(FRIO).lerp(CALIENTE, Math.max(0, 1 - Math.abs(x) / 2) * 0.85 + (y < -1 ? 0.15 : 0)));
        }
        nube.instanceMatrix.needsUpdate = true;
        if (nube.instanceColor) nube.instanceColor.needsUpdate = true;
        agua_.opacity = ver('conv');
        // radiación
        ondas.poner((i) => {
          const fila = Math.floor(i / 15) - 1, k = ((i % 15) / 15 + st.t * 0.35) % 1;
          return [-0.55 - k * 3.2, -2.3 + fila * (0.12 + k * 0.42) + Math.sin(k * 30 - st.t * 4) * 0.13, 0.5, 0.065];
        });
        onda.opacity = ver('rad'); piel.opacity = !st.caso || st.caso === 'rad' ? 1 : 0.4;
      },
    };
  };
}
