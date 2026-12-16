// Cómo viaja el calor además de la conducción: convección (en un líquido) y radiación (a través del vacío)
import * as THREE from 'three';
import { h, seccion, boton, interruptor, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { texturaSuave, vidrio, agua } from './util.js';
import { grafico } from './grafico.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';

const ANCHO = 9, ALTO = 5, BASE = -2; // la olla
const N = 150;
const FRIO = new THREE.Color('#2B6FE0'), CALIENTE = new THREE.Color('#E5484D');

function conveccion(app, fin) {
  return (tl, zona) => {
    const st = { llama: true, bx: 0, fuerza: 0, t: 0, arrastra: false, calentando: 0, tinta: -1 };
    const vid = tl.guardar(vidrio());
    tl.caja(ANCHO + 0.3, ALTO + 0.6, 2.2, vid, 0, BASE + ALTO / 2 + 0.2, 0).renderOrder = 4;
    const liq = tl.guardar(agua('#4C9BE0', 0.16));
    tl.caja(ANCHO, ALTO, 2, liq, 0, BASE + ALTO / 2, 0).renderOrder = 3;
    const gota = tl.basico({ color: '#FFFFFF' });
    const geo = tl.guardar(new THREE.SphereGeometry(0.13, 10, 8));
    const nube = new THREE.InstancedMesh(geo, gota, N);
    tl.raiz.add(nube);
    const part = Array.from({ length: N }, (_, i) => ({ x: -ANCHO / 2 + 0.25 + ((i * 0.618) % 1) * (ANCHO - 0.5), y: BASE + 0.2 + ((i * 0.377) % 1) * (ALTO - 0.4), z: Math.sin(i * 7.3) * 0.8, T: 0.1 }));
    // mechero que se puede arrastrar
    const mechero = new THREE.Group(); mechero.position.set(0, BASE - 1.5, 0); tl.raiz.add(mechero);
    tl.cil(0.55, 0.9, tl.mat({ color: '#5E6775', metalness: 0.6, roughness: 0.4 }), 0, -0.4, 0, mechero);
    const fuego = [0, 1, 2].map(i => {
      const s = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: ['#FF7A2F', '#FFC93C', '#3D8BFF'][i], transparent: true, depthWrite: false })));
      s.position.set(0, [0.55, 0.35, 0.15][i], 0.3); mechero.add(s); return s;
    });
    const toque = tl.caja(2, 2.2, 1.5, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, mechero);
    tl.cartel('Arrastre el mechero', 0.36, 0, -1.25, 0.8, {}, mechero);
    // flechas que muestran la corriente
    const rot = tl.cartel(' ', 0.46, 0, BASE + ALTO + 0.95, 0);
    // colorante
    const tinta = tl.bola(0.28, tl.mat({ color: '#8E24AA', emissive: '#5A1670', emissiveIntensity: 0.4 }), 0, 0, 1.05);
    tinta.visible = false;
    const rastro = Array.from({ length: 40 }, () => { const b = tl.bola(0.09, tl.basico({ color: '#8E24AA', transparent: true, opacity: 0.6 }), 0, 0, 1.05); b.visible = false; return b; });
    const pt = { x: 0, y: 0 };
    let nr = 0, tr = 0;

    const sw = interruptor('Mechero encendido', true, (v) => { st.llama = v; });
    zona.append(
      texto('En un líquido o un gas el calor viaja también con la materia que se mueve: eso es la <b>convección</b>.'),
      seccion('Montaje', sw, h('div', { class: 'acciones' }, boton('Echar colorante', () => { pt.x = st.bx + 0.3; pt.y = BASE + 0.3; st.tinta = 0; nr = 0; rastro.forEach(b => { b.visible = false; }); }))),
      texto('Rojo: agua más caliente. Azul: más fría.', 'suave'));
    fin.decir('Mire hacia dónde se mueve el agua sobre el mechero. Puede arrastrarlo o echar colorante.');

    // velocidad de la corriente: sube sobre el mechero y baja por las paredes (dos remolinos)
    function corriente(x, y) {
      const izq = x < st.bx;
      const borde = izq ? -ANCHO / 2 : ANCHO / 2;
      const w = Math.max(0.6, Math.abs(st.bx - borde));
      const s = Math.min(1, Math.abs(x - borde) / w), r = Math.min(1, Math.max(0, (y - BASE) / ALTO));
      return [(izq ? 1 : -1) * Math.sin(Math.PI * s) * Math.cos(Math.PI * r) * 1.7 * st.fuerza, -Math.cos(Math.PI * s) * Math.sin(Math.PI * r) * 1.5 * st.fuerza];
    }
    const limitar = (p) => {
      p.x = Math.max(-ANCHO / 2 + 0.18, Math.min(ANCHO / 2 - 0.18, p.x));
      p.y = Math.max(BASE + 0.18, Math.min(BASE + ALTO - 0.18, p.y));
    };
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    return {
      caja: () => cajaDe(-5.8, -5.2, 5.8, 4.6, 1.2),
      alPasar: (ray) => ray.intersectObject(toque, false).length > 0,
      alPresionar(ray) { if (!ray.intersectObject(toque, false).length) return false; st.arrastra = true; return true; },
      alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) st.bx = Math.max(-3.4, Math.min(3.4, p.x)); },
      alSoltar() { st.arrastra = false; },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        st.t += dt;
        mechero.position.x += (st.bx - mechero.position.x) * Math.min(1, dt * 14);
        st.fuerza += ((st.llama ? 1 : 0) - st.fuerza) * Math.min(1, dt * (st.llama ? 0.5 : 0.25));
        fuego.forEach((s, i) => { s.visible = st.llama; s.scale.set(1.1 - i * 0.25, (1.5 - i * 0.3) * (0.9 + Math.sin(st.t * 21 + i) * 0.1), 1); });
        part.forEach((q, i) => {
          const [u, v] = corriente(q.x, q.y);
          q.x += (u + Math.sin(st.t * 3 + i) * 0.12) * dt; q.y += (v + Math.cos(st.t * 2.6 + i * 2) * 0.12) * dt;
          limitar(q);
          const r = (q.y - BASE) / ALTO;
          if (st.llama && r < 0.22 && Math.abs(q.x - st.bx) < 1.4) q.T = Math.min(1, q.T + dt * 1.8);
          q.T = Math.max(0.05, q.T - dt * (r > 0.78 ? 0.45 : 0.07));
          m4.makeTranslation(q.x, q.y, q.z); nube.setMatrixAt(i, m4);
          nube.setColorAt(i, col.copy(FRIO).lerp(CALIENTE, q.T));
        });
        nube.instanceMatrix.needsUpdate = true;
        if (nube.instanceColor) nube.instanceColor.needsUpdate = true;
        if (st.tinta >= 0) {
          st.tinta += dt;
          const [u, v] = corriente(pt.x, pt.y);
          pt.x += u * dt; pt.y += v * dt; limitar(pt);
          tinta.visible = true; tinta.position.set(pt.x, pt.y, 1.05);
          tr += dt;
          if (tr > 0.22) { tr = 0; const b = rastro[nr++ % rastro.length]; b.visible = true; b.position.copy(tinta.position); }
        }
        tl.escribir(rot, st.llama ? 'Sube lo caliente, baja lo frío' : 'Sin llama, la corriente se va apagando');
        if (st.llama) st.calentando += dt;
        if (st.calentando > 6) { st.calentando = -1e9; fin.preguntar('sube'); }
      },
    };
  };
}

function radiacion(app, fin) {
  return (tl, zona) => {
    const st = { luz: false, x: -5, T: [20, 20], t: 0, seg: 0, muestra: 0, arrastra: false, listo: false };
    const PX = 1.6;
    // campana de vacío alrededor de las placas
    const vid = tl.guardar(vidrio());
    tl.cil(2.6, 4.4, vid, PX, 0.2, 0, undefined, { abierto: true }).renderOrder = 4;
    const cupula = tl.bola(2.6, vid, PX, 2.4, 0); cupula.scale.set(2.6, 1, 2.6); cupula.renderOrder = 4;
    tl.cil(3, 0.3, tl.mat({ color: '#5E6775', metalness: 0.6, roughness: 0.4 }), PX, -2.2, 0);
    tl.cartel('Sin aire (vacío)', 0.44, PX, 3.9, 0);
    const placas = [
      { n: 'Placa negra', y: 1.15, color: '#1C2230', absorbe: 0.9, rug: 0.9, met: 0 },
      { n: 'Placa plateada', y: -0.95, color: '#E8ECF2', absorbe: 0.25, rug: 0.15, met: 0.9 },
    ].map(p => {
      tl.caja(0.25, 1.5, 1.5, tl.mat({ color: p.color, roughness: p.rug, metalness: p.met }), PX - 0.4, p.y, 0);
      tl.cartel(p.n, 0.34, PX + 1.1, p.y + 0.45, 0.6);
      return { ...p, rot: tl.cartel('20,0 °C', 0.5, PX + 1.1, p.y - 0.2, 0.6) };
    });
    // lámpara que se arrastra
    const lampara = new THREE.Group(); lampara.position.set(st.x, 0.1, 0); tl.raiz.add(lampara);
    const ampolleta = tl.mat({ color: '#FFF6D8', emissive: '#FFB020', emissiveIntensity: 0, roughness: 0.2 });
    tl.bola(0.8, ampolleta, 0, 0, 0, lampara);
    tl.cil(0.35, 0.6, tl.mat({ color: '#5E6775' }), -0.85, 0, 0, lampara).rotation.z = Math.PI / 2;
    const halo = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFC93C', transparent: true, depthWrite: false })));
    lampara.add(halo);
    const toque = tl.caja(2.2, 2.2, 1.6, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, lampara);
    tl.cartel('Arrastre la lámpara', 0.34, 0, -1.35, 0.6, {}, lampara);
    const onda = tl.basico({ color: '#FFB020' });
    const puntos = Array.from({ length: 60 }, () => tl.bola(0.07, onda, 0, 0, 0.3));
    const g = grafico(tl, { ancho: 7.4, x: [0, 60], y: [15, 95], ejeX: 'segundos', ejeY: '°C', series: [{ nombre: 'Negra', color: '#1C2230' }, { nombre: 'Plateada', color: '#8C9BB8' }] });
    g.malla.position.set(8.6, 0.6, 0);

    const sw = interruptor('Lámpara', false, (v) => { st.luz = v; });
    zona.append(
      texto('El Sol nos calienta a través del espacio vacío: la energía viaja como <b>radiación</b>, sin necesidad de materia.'),
      seccion('Montaje', sw, h('div', { class: 'acciones' }, boton('Enfriar y borrar el gráfico', () => { st.T = [20, 20]; st.seg = 0; st.listo = false; g.limpiar(); }))),
      texto('Encienda la lámpara y compare las dos placas. Acérquela o aléjela.', 'suave'));
    fin.decir('Dentro de la campana no hay aire. Encienda la <b>lámpara</b> y mire los dos termómetros.');

    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    return {
      caja: () => cajaDe(-7.6, -3, 12.6, 4.5, 1.2),
      alPasar: (ray) => ray.intersectObject(toque, false).length > 0,
      alPresionar(ray) { if (!ray.intersectObject(toque, false).length) return false; st.arrastra = true; return true; },
      alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) st.x = Math.max(-6.5, Math.min(-3, p.x)); },
      alSoltar() { st.arrastra = false; },
      alTocar(ray) { if (ray.intersectObject(toque, false).length) { st.luz = !st.luz; sw.poner(st.luz); } },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        st.t += dt;
        lampara.position.x = st.x;
        ampolleta.emissiveIntensity = st.luz ? 1.5 : 0;
        halo.visible = st.luz; halo.scale.setScalar(3.4);
        const d = PX - st.x, flujo = st.luz ? 150 / (d * d) : 0; // decae con el cuadrado de la distancia
        placas.forEach((pl, i) => {
          st.T[i] += (flujo * pl.absorbe - 0.09 * (st.T[i] - 20)) * dt;
          tl.escribir(pl.rot, `${dec(st.T[i])} °C`);
        });
        puntos.forEach((b, i) => {
          b.visible = st.luz;
          const f = (st.t * 0.55 + (i % 20) / 20) % 1, fila = Math.floor(i / 20) - 1;
          const x0 = st.x + 0.9, x = x0 + f * (PX - 0.55 - x0);
          b.position.set(x, 0.1 + fila * (0.15 + f * 1.05) + Math.sin(f * 30 - st.t * 6) * 0.14, 0.35);
        });
        if (st.luz && st.seg < 60) {
          st.seg += dt * 2; st.muestra += dt;
          if (st.muestra > 0.2) { st.muestra = 0; g.punto(0, st.seg, st.T[0]); g.punto(1, st.seg, st.T[1]); g.pintar(); }
          if (!st.listo && st.seg > 16) { st.listo = true; fin.preguntar('vacio'); }
        }
      },
    };
  };
}

export function escenaTransporte(app, grupo) {
  const fin = cierre(app, 'experimentos/conveccion', [
    { id: 'sube', q: '¿Por qué sube el agua que está sobre el mechero?', op: ['Al calentarse se expande, queda menos densa y flota', 'La llama la empuja', 'Al calentarse pesa más'], ok: 0,
      si: 'La fría, más densa, baja a ocupar su lugar: se forma una corriente de convección.', no: 'Piense en qué flota: ¿algo más denso o menos denso?' },
    { id: 'vacio', q: 'No hay aire en la campana. ¿Cómo llegó el calor a las placas?', op: ['Por radiación', 'Por conducción', 'Por convección'], ok: 0,
      si: 'La conducción y la convección necesitan materia; la radiación no. Y la placa negra absorbe más.', no: '¿Cuál de las tres puede viajar sin materia?' },
  ]);
  const esc = conPartes(app, grupo, [['conveccion', 'Convección', conveccion(app, fin)], ['radiacion', 'Radiación', radiacion(app, fin)]], { titulo: 'Cómo viaja el calor' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
