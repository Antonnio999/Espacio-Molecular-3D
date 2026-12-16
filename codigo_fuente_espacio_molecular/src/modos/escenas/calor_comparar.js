// Transferencia de calor → Comparar: una olla sobre la llama muestra las tres formas a la vez.
// La cuchara (conducción), el agua (convección) y la mano al costado (radiación).
import * as THREE from 'three';
import { h, seccion, boton, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { texturaSuave, vidrio, agua } from './util.js';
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

    // mesa, quemador y llama
    tl.caja(11.4, 0.3, 4.6, tl.mat({ color: '#D9C2A0', roughness: 0.75 }), -0.3, -3.15, 0);
    const negro = tl.mat({ color: '#3A4252', metalness: 0.6, roughness: 0.4 });
    tl.cil(0.7, 0.45, negro, 0, -2.78, 0);
    [-1.9, 1.9].forEach(x => tl.caja(0.16, 1.4, 0.16, negro, x, -2.3, 0.6));
    const fuego = ['#FF7A2F', '#FFC93C', '#3D8BFF'].map((color, i) => {
      const s = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color, transparent: true, depthWrite: false })));
      s.position.set(0, [-2.05, -2.25, -2.45][i], 0.3); tl.raiz.add(s); return s;
    });

    // olla de vidrio con agua, borde y mango
    const vid = tl.guardar(vidrio());
    tl.cil(2.2, 2.4, vid, 0, -0.4, 0, undefined, { abierto: true }).renderOrder = 4;
    const metal = tl.mat({ color: '#AEB6C2', metalness: 0.8, roughness: 0.3 });
    tl.cil(2.22, 0.12, metal, 0, -1.6, 0);
    tl.toro(2.2, 0.08, metal, 0, 0.8, 0).rotation.x = Math.PI / 2;
    tl.caja(1.3, 0.2, 0.45, metal, -2.85, 0.6, 0);
    const liq = tl.guardar(agua('#4C9BE0', 0.2));
    tl.cil(2.12, 1.9, liq, 0, -0.55, 0).renderOrder = 3;

    // cuchara de metal apoyada en el borde
    const acero = tl.mat({ color: '#C9CED6', metalness: 0.9, roughness: 0.2 });
    const punta = v3(0.75, -1.15, 0.4), codo = v3(3.05, 2.05, 0.4);
    tl.varilla(punta, codo, 0.11, acero);
    tl.bola(1, acero, 0.66, -1.27, 0.4).scale.set(0.34, 0.46, 0.14);
    const eje = codo.clone().sub(punta), lado = v3(-eje.y, eje.x, 0).normalize();
    const vecinas = Array.from({ length: 13 }, (_, i) => {
      const m = tl.basico({ color: '#FFFFFF', transparent: true });
      return { m, k: i / 12, b: tl.bola(0.13, m, 0, 0, 0.55) };
    });

    // agua que circula en dos remolinos: sube por el centro y baja por las paredes
    const agua_ = tl.basico({ color: '#FFFFFF', transparent: true });
    const nube = new THREE.InstancedMesh(tl.guardar(new THREE.SphereGeometry(0.11, 10, 8)), agua_, 56);
    tl.raiz.add(nube); nube.renderOrder = 2;

    // mano abierta al costado, con la palma hacia la llama
    const piel = tl.mat({ color: '#E3A983', roughness: 0.65, transparent: true });
    const mano = new THREE.Group(); mano.position.set(-4.25, -2.2, 0.2); mano.rotation.y = -1; tl.raiz.add(mano); // girada para que se vean los dedos
    const dedo = (r, largo, x, y, z, giro = 0) => { const d = tl.malla(tl.guardar(new THREE.CapsuleGeometry(r, largo, 4, 10)), piel, x, y, z, mano); d.rotation.z = giro; return d; };
    tl.caja(0.4, 0.95, 0.95, piel, 0, -0.1, 0, mano);
    [-0.33, -0.11, 0.11, 0.33].forEach((z, i) => dedo(0.105, [0.5, 0.64, 0.6, 0.46][i], 0, 0.62, z));
    dedo(0.13, 0.4, 0.22, 0.14, 0.5, -0.65);
    dedo(0.24, 0.45, -0.05, -0.82, 0);

    // ondas desde la llama hasta la mano
    const onda = tl.basico({ color: '#FF8A1F', transparent: true });
    const ondas = Array.from({ length: 45 }, (_, i) => ({ b: tl.bola(0.065, onda, 0, 0, 0.5), fila: Math.floor(i / 15) - 1, f: (i % 15) / 15 }));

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
        fuego.forEach((s, i) => s.scale.set(1.5 - i * 0.35, (1.3 - i * 0.28) * (0.9 + Math.sin(st.t * 21 + i) * 0.1), 1));
        // conducción: vibran más junto al agua caliente y el empujón avanza hacia el mango
        vecinas.forEach(({ m, k, b }) => {
          const calor = 1 - k * 0.75, pulso = Math.max(0, Math.sin(st.t * 3.2 - k * 7)), a = (0.04 + 0.1 * calor) * (0.7 + 0.6 * pulso);
          b.position.copy(punta).addScaledVector(eje, 0.12 + k * 0.88).addScaledVector(lado, Math.sin(st.t * 17 + k * 40) * a);
          b.position.z = 0.55 + Math.cos(st.t * 13 + k * 31) * a * 0.5;
          m.color.copy(FRIO).lerp(CALIENTE, Math.min(1, calor * (0.8 + 0.4 * pulso))); m.opacity = ver('cond');
        });
        // convección
        for (let i = 0; i < 56; i++) {
          const der = i % 2, f = (st.t * 0.14 + Math.floor(i / 2) / 28) % 1, a = f * Math.PI * 2, r = i % 4 < 2 ? 1 : 0.62;
          const cx = der ? 1.02 : -1.02, x = cx + (der ? -1 : 1) * Math.cos(a) * 0.86 * r, y = -0.6 + Math.sin(a) * 0.78 * r;
          m4.makeTranslation(x, y, Math.sin(i * 7.3) * 0.7); nube.setMatrixAt(i, m4);
          nube.setColorAt(i, col.copy(FRIO).lerp(CALIENTE, Math.max(0, 1 - Math.abs(x) / 2) * 0.85 + (y < -1 ? 0.15 : 0)));
        }
        nube.instanceMatrix.needsUpdate = true;
        if (nube.instanceColor) nube.instanceColor.needsUpdate = true;
        agua_.opacity = ver('conv');
        // radiación
        ondas.forEach(({ b, fila, f }) => {
          const k = (f + st.t * 0.35) % 1;
          b.position.set(-0.55 - k * 3.2, -2.3 + fila * (0.12 + k * 0.42) + Math.sin(k * 30 - st.t * 4) * 0.13, 0.5);
        });
        onda.opacity = ver('rad'); piel.opacity = !st.caso || st.caso === 'rad' ? 1 : 0.4;
      },
    };
  };
}
