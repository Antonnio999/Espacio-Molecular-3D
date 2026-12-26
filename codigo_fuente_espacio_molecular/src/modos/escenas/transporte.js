// Transferencia de calor, en una sola pestaña de cuatro partes: conducción (calor.js), convección (en un líquido),
// radiación (a través del vacío) y comparar las tres (calor_comparar.js)
import * as THREE from 'three';
import { crearApartar } from '../../choques3d_calc.js';
import { LIVIANO } from '../../dispositivo.js';
import { h, seccion, boton, interruptor, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { texturaSuave } from './util.js';
import { vidrio, conFondo, acabado } from '../../arte3d.js';
import { mechero as mecheroDe, fuegoEnCapas, BOCA_MECHERO, mesa, ampolleta as ampolletaDe, termometro, torno, juntar, cajita, bolitasSueltas, enLiquido, matMetal, ORDEN_DENTRO } from '../../piezas.js';
import { graficoVivo } from './grafico_vivo.js';
import { escenaCalor } from './calor.js';
import { compararCalor } from './calor_comparar.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';
import { sonido } from '../../sonido.js';
import { fondo } from '../../sonido_app.js';

const ANCHO = 9, ALTO = 5, BASE = -2; // la olla
const N = 150;
const FRIO = new THREE.Color('#2B6FE0'), CALIENTE = new THREE.Color('#E5484D');

function conveccion(app, fin) {
  return (tl, zona) => {
    const st = { llama: true, bx: 0, fuerza: 0, t: 0, arrastra: false, calentando: 0, tinta: -1 };
    const SUELO = BASE - 2.35, metal = matMetal(tl, 'metal', '#8A93A3');
    mesa(tl, { ancho: ANCHO + 2.4, fondo: 3.4, alto: 0.26, y: SUELO });
    // el acuario se apoya en un marco de cuatro patas; debajo corre el mechero
    tl.malla(tl.guardar(juntar([
      ...[-1, 1].map((s) => [cajita(ANCHO + 0.4, 0.1, 0.14, 0.03), [0, BASE - 0.16, s * 1.0]]),
      ...[-1, 1].flatMap((s) => [-1, 1].map((q) => [new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), [s * (ANCHO / 2 + 0.05), SUELO + 1.1, q * 1.0]])),
      ...[-1, 1].map((s) => [cajita(0.12, 0.1, 2.1, 0.03), [s * (ANCHO / 2 + 0.05), BASE - 0.16, 0]])])), metal, 0, 0, 0);
    const vid = tl.guardar(vidrio()), W = ANCHO + 0.24, D2 = 2.24, BORDE = BASE + ALTO + 0.5;
    const pared = (w, a, d, x, y, z) => [cajita(w, a, d, 0.04), [x, y, z]], alto = ALTO + 0.6, ym = BASE - 0.1 + alto / 2;
    const acuario = conFondo(tl.malla(tl.guardar(juntar([pared(W, 0.1, D2, 0, BASE - 0.06, 0), pared(W, alto, 0.1, 0, ym, D2 / 2), pared(W, alto, 0.1, 0, ym, -D2 / 2), pared(0.1, alto, D2, -W / 2, ym, 0), pared(0.1, alto, D2, W / 2, ym, 0)])), vid, 0, 0, 0));
    acuario.renderOrder = 4;
    // el canto de arriba, más marcado: así se ve dónde termina el vidrio
    tl.malla(tl.guardar(juntar([-1, 1].flatMap((s) => [pared(W + 0.1, 0.07, 0.14, 0, BORDE, (s * D2) / 2), pared(0.14, 0.07, D2, (s * W) / 2, BORDE, 0)]))), tl.mat({ color: '#B9CCDF', roughness: 0.2, transparent: true, opacity: 0.75 }), 0, 0, 0).renderOrder = 4;
    const liq = tl.mat({ color: '#8CC4F0', roughness: 0.06, transparent: true, opacity: 0.3, depthWrite: false });
    tl.malla(tl.guardar(cajita(ANCHO, ALTO, 2, 0.08)), liq, 0, BASE + ALTO / 2, 0).renderOrder = 2;
    const gota = enLiquido(tl.basico({ color: '#FFFFFF' }));
    const geo = tl.guardar(new THREE.SphereGeometry(0.13, LIVIANO ? 9 : 12, LIVIANO ? 6 : 9));
    const nube = new THREE.InstancedMesh(geo, gota, N); nube.renderOrder = ORDEN_DENTRO; nube.frustumCulled = false; tl.guardar(nube);
    tl.raiz.add(nube);
    const part = Array.from({ length: N }, (_, i) => ({ x: -ANCHO / 2 + 0.25 + ((i * 0.618) % 1) * (ANCHO - 0.5), y: BASE + 0.2 + ((i * 0.377) % 1) * (ALTO - 0.4), z: Math.sin(i * 7.3) * 0.8, T: 0.1 }));
    // mechero que se puede arrastrar
    const mechero = new THREE.Group(); mechero.position.set(0, BASE - 1.5, 0); tl.raiz.add(mechero);
    const ESC = 0.5;
    mecheroDe(tl, { y: -0.85, escala: ESC, padre: mechero, manguera: [[-0.85, 0.48, 0], [-1.35, 0.42, -0.1], [-1.75, 0.13, -0.5], [-2.0, 0.1, -1.2], [-2.1, 0.1, -2.4]] });
    const fuego = fuegoEnCapas(tl, ['#2F6BFF', '#6FA8FF', '#BFE0FF'], { y: -0.85 + BOCA_MECHERO * ESC, escala: 0.6, padre: mechero });
    const toque = tl.caja(2, 2.2, 1.5, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, mechero);
    tl.cartel('Arrastre el mechero', 0.36, 0, -1.42, 0.8, {}, mechero);
    // flechas grandes de la corriente: roja la que sube sobre el mechero, azules las que bajan junto a las paredes
    const geoFlecha = tl.guardar(new THREE.ShapeGeometry(new THREE.Shape([[-0.15, -1.3], [0.15, -1.3], [0.15, 1.25], [0.52, 1.2], [0, 2.1], [-0.52, 1.2], [-0.15, 1.25]].map(([x, y]) => new THREE.Vector2(x, y)))));
    const flechaDe = (color, baja) => {
      const g = new THREE.Group(); tl.raiz.add(g);
      const m = tl.basico({ color, transparent: true, opacity: 0.85, depthTest: false });
      const f = tl.malla(geoFlecha, m, 0, 0, 0, g); f.renderOrder = 8; if (baja) f.rotation.z = Math.PI;
      return { g, m };
    };
    const sube = flechaDe('#E5484D', false), bajan = [flechaDe('#2B6FE0', true), flechaDe('#2B6FE0', true)];
    const rotSube = tl.cartel('caliente: menos densa, sube', 0.46, 0, BASE + ALTO + 0.95, 0.2, { color: '#B4232A', borde: '#F1C0C0' });
    const rotBaja = tl.cartel('fría: más densa, baja', 0.46, 0, BASE - 0.6, 1.2, { color: '#1D4ED8', borde: '#BFD3F9' });
    // colorante
    const tinta = tl.bola(0.28, enLiquido(tl.mat({ color: '#8E24AA', emissive: '#5A1670', emissiveIntensity: 0.4 })), 0, 0, 1.05);
    tinta.visible = false; tinta.renderOrder = ORDEN_DENTRO;
    const estela = bolitasSueltas(tl, 40, tl.basico({ color: '#8E24AA', transparent: true, opacity: 0.6 })), rastro = estela.bolas;
    rastro.forEach(b => { b.scale.setScalar(0.09); b.visible = false; });
    const pt = { x: 0, y: 0 };
    // las porciones de agua se hacen lugar unas a otras, y también a la gota de colorante
    const z0 = part.map((q) => q.z), gotaTinta = { p: tinta.position, bolas: [[0, 0, 0, 0.28]], get fuera() { return !tinta.visible; } };
    const apartar = crearApartar(part, 0.13, { min: { x: -ANCHO / 2 + 0.05, y: BASE + 0.05, z: -0.95 }, max: { x: ANCHO / 2 - 0.05, y: BASE + ALTO - 0.05, z: 0.95 }, fijos: [gotaTinta] });
    let nr = 0, tr = 0;

    const sw = interruptor('Mechero encendido', true, (v) => { st.llama = v; });
    zona.append(
      texto('En un líquido o un gas el calor viaja también con la materia que se mueve: eso es la <b>convección</b>.'),
      seccion('Montaje', sw, h('div', { class: 'acciones' }, boton('Echar colorante', () => { pt.x = st.bx + 0.3; pt.y = BASE + 0.3; st.tinta = 0; nr = 0; rastro.forEach(b => { b.visible = false; }); }))),
      texto('Rojo: agua más caliente. Azul: más fría. Cada bolita es una porción de agua, no una molécula. Al calentarse, las partículas del agua se separan un poco; no se agrandan.', 'suave'));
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
        fuego.vivir(st.t, st.llama ? 1 : 0);
        if (st.llama) fondo('llama', 0.32); if (st.fuerza > 0.1) fondo('agua', 0.3 * st.fuerza, 0.2);
        part.forEach((q, i) => {
          const [u, v] = corriente(q.x, q.y);
          q.x += (u + Math.sin(st.t * 3 + i) * 0.12) * dt; q.y += (v + Math.cos(st.t * 2.6 + i * 2) * 0.12) * dt;
          q.z += (z0[i] - q.z) * Math.min(1, dt * 2);
          limitar(q);
          const r = (q.y - BASE) / ALTO;
          if (st.llama && r < 0.22 && Math.abs(q.x - st.bx) < 1.4) q.T = Math.min(1, q.T + dt * 1.8);
          q.T = Math.max(0.05, q.T - dt * (r > 0.78 ? 0.45 : 0.07));
          nube.setColorAt(i, col.copy(FRIO).lerp(CALIENTE, q.T));
        });
        apartar();
        part.forEach((q, i) => { m4.makeTranslation(q.x, q.y, q.z); nube.setMatrixAt(i, m4); });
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
        estela.seguir();
        const fuerza = st.fuerza, mx = mechero.position.x;
        sube.g.position.set(mx, BASE + ALTO / 2, 1.15);
        bajan.forEach((f, i) => {
          const x = (i ? 1 : -1) * (ANCHO / 2 - 0.55);
          f.g.position.set(x, BASE + ALTO / 2, 1.15);
          f.g.visible = fuerza > 0.05 && Math.abs(x - mx) > 1.4; // con el mechero pegado a una pared, esa flecha estorbaría
          f.m.opacity = 0.85 * fuerza;
        });
        sube.g.visible = fuerza > 0.05; sube.m.opacity = 0.85 * fuerza;
        rotSube.position.x = Math.max(-2.6, Math.min(2.6, mx));
        rotBaja.position.x = mx > 0 ? -3.3 : 3.3; // del lado contrario al mechero
        rotSube.visible = rotBaja.visible = fuerza > 0.25;
        tl.escribir(rotSube, st.llama ? 'caliente: menos densa, sube' : 'sin llama, la corriente se apaga');
        if (st.llama) st.calentando += dt;
        if (st.calentando > 6) { st.calentando = -1e9; fin.preguntar('sube'); }
      },
    };
  };
}

function radiacion(app, fin) {
  return (tl, zona) => {
    const st = { luz: false, x: -5, T: [20, 20], t: 0, seg: 0, muestra: 0, arrastra: false, listo: false, ver: null };
    const PX = 1.6, PLX = 1.1, GIRO = -35 * Math.PI / 180; // placas giradas 35° hacia la lámpara
    // campana de vacío alrededor de las placas
    const vid = tl.guardar(vidrio());
    const SUELO = -2.35;
    conFondo(tl.malla(tl.guardar(torno([[2.98, 0], [2.98, 0.1], [2.83, 0.14], [2.8, 0.3], [2.8, 4.45], [2.7, 4.85], [2.4, 5.2], [1.8, 5.44], [1, 5.57], [0.25, 5.6], [0.17, 5.66], [0.26, 5.75], [0.24, 5.85], [0, 5.9]])), vid, PX + 0.3, -2.05, 0)).renderOrder = 4;
    mesa(tl, { ancho: 13.4, fondo: 6.4, alto: 0.26, x: -1.1, y: SUELO, apoyos: [[PX + 1.4, 0, 3.1]] });
    // base de la campana con la llave por donde se sacó el aire
    tl.malla(tl.guardar(juntar([[torno([[0, 0], [3.1, 0], [3.2, 0.05], [3.2, 0.2], [3.12, 0.28], [3.0, 0.3], [0, 0.3]])], [new THREE.CylinderGeometry(0.09, 0.09, 0.7, 12), [2.4, 0.15, 2.3], [Math.PI / 2, 0, -0.8]], [cajita(0.12, 0.34, 0.12, 0.03), [2.62, 0.3, 2.52]]])), matMetal(tl, 'metal', '#5E6775'), PX + 0.3, SUELO, 0);
    // las dos placas cuelgan de una varilla que va por detrás
    tl.malla(tl.guardar(juntar([[new THREE.CylinderGeometry(0.05, 0.05, 4.5, 12), [PLX + 0.14, 0.2, -0.2]], [torno([[0, 0], [0.4, 0], [0.42, 0.06], [0.12, 0.12], [0, 0.12]]), [PLX + 0.14, -2.05, -0.2]]])), matMetal(tl, 'metal', '#8A93A3'), 0, 0, 0);
    tl.cartel('Sin aire (vacío)', 0.44, PX + 0.3, 4.15, 0);
    // una sobre la otra: así las dos están a la misma distancia de la lámpara y la comparación es justa
    const geoPlaca = tl.guardar(cajita(2, 2, 0.12, 0.035));
    const placas = [
      { n: 'Placa negra', y: 1.2, absorbe: 0.9, m: { color: '#1C2230', roughness: 1, metalness: 0, envMapIntensity: 0.25 } }, // mate: casi no refleja
      { n: 'Placa plateada', y: -0.95, absorbe: 0.25, m: { ...acabado('metal', '#E8ECF2'), metalness: 0.85, roughness: 0.28 } }, // satinada
    ].map(p => {
      tl.malla(geoPlaca, tl.mat(p.m), PLX, p.y, 0).rotation.y = GIRO;
      // su termómetro, apoyado en el borde de la placa
      const termo = termometro(tl, { x: PLX + 0.95 * Math.cos(GIRO) + 0.19 * Math.sin(GIRO), y: p.y - 0.95, z: -0.95 * Math.sin(GIRO) + 0.19 * Math.cos(GIRO), r: 0.12, alto: 1.95 });
      tl.cartel(p.n, 0.34, 3.85, p.y + 0.3, 0.6);
      return { ...p, termo, rot: tl.cartel('20,0 °C', 0.5, 3.85, p.y - 0.3, 0.6) };
    });
    // lámpara que se arrastra
    const lampara = new THREE.Group(); lampara.position.set(st.x, 0.1, 0); tl.raiz.add(lampara);
    const foco = new THREE.Group(); foco.rotation.z = -Math.PI / 2; foco.position.x = -1.1; lampara.add(foco); // mira hacia las placas
    const ampolleta = ampolletaDe(tl, { escala: 1.05, padre: foco });
    tl.malla(tl.guardar(torno([[0.3, 0.3], [0.46, 0.34], [0.74, 0.62], [0.95, 1.05], [0.98, 1.1], [0.93, 1.08], [0.7, 0.66], [0.43, 0.4], [0.3, 0.37]])), matMetal(tl, 'metal', '#8A93A3'), 0, 0, 0, foco);
    // pie de la lámpara, sobre el mesón
    tl.malla(tl.guardar(juntar([[new THREE.CylinderGeometry(0.055, 0.055, 2.5, 12), [0, -1.25, 0]], [torno([[0, 0], [0.62, 0], [0.66, 0.05], [0.6, 0.13], [0.12, 0.19], [0, 0.19]]), [0, -2.45, 0]], [new THREE.CylinderGeometry(0.36, 0.36, 0.62, 20), [0.1, 0, 0], [0, 0, Math.PI / 2]]])), matMetal(tl, 'metal', '#5E6775'), -1.12, 0, 0, lampara);
    const halo = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFC93C', transparent: true, depthWrite: false })));
    lampara.add(halo);
    const toque = tl.caja(2.2, 2.2, 1.6, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0, lampara);
    tl.cartel('Arrastre la lámpara', 0.34, 0, -1.35, 0.6, {}, lampara);
    const onda = tl.basico({ color: '#FFB020' });
    const puntos = bolitasSueltas(tl, 60, onda);

    const g = graficoVivo(app, {
      titulo: 'Temperatura de cada placa', ejeX: 'segundos', x: [0, 60], y: [15, 95],
      series: [{ nombre: 'Negra', color: '#1C2230' }, { nombre: 'Plateada', color: '#64748B' }],
      puedeExplorar: () => !st.luz || st.seg >= 60,
      alExplorar: (_t, v) => { st.ver = v; }, alSalir: () => { st.ver = null; },
    });
    function enfriar() { st.T = [20, 20]; st.seg = 0; st.muestra = 0; st.listo = false; st.ver = null; g.limpiar(); g.poner(0, st.T); }
    enfriar();

    const sw = interruptor('Lámpara', false, (v) => { st.luz = v; sonido.tocar(v ? 'interruptor' : 'interruptor:no'); });
    zona.append(
      texto('El Sol nos calienta a través del espacio vacío: la energía viaja como <b>radiación</b>, sin necesidad de materia.'),
      seccion('Montaje', sw, h('div', { class: 'acciones' }, boton('Enfriar y borrar el gráfico', enfriar))),
      texto('Encienda la lámpara y compare las dos placas. Acérquela o aléjela.', 'suave'));
    fin.decir('Dentro de la campana no hay aire. Encienda la <b>lámpara</b> y mire los dos termómetros.');

    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    return {
      caja: () => cajaDe(-7.6, -3, 5, 4.5, 1.2),
      alPasar: (ray) => ray.intersectObject(toque, false).length > 0,
      alPresionar(ray) { if (!ray.intersectObject(toque, false).length) return false; st.arrastra = true; return true; },
      alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) st.x = Math.max(-6.5, Math.min(-3, p.x)); },
      alSoltar() { st.arrastra = false; },
      alTocar(ray) { if (ray.intersectObject(toque, false).length) { st.luz = !st.luz; sw.poner(st.luz); sonido.tocar(st.luz ? 'interruptor' : 'interruptor:no'); } },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        st.t += dt;
        lampara.position.x = st.x;
        ampolleta.encender(st.luz ? 1 : 0);
        halo.visible = st.luz; halo.scale.setScalar(3.4);
        const d = PX - st.x, flujo = st.luz ? 150 / (d * d) : 0; // decae con el cuadrado de la distancia
        placas.forEach((pl, i) => {
          st.T[i] += (flujo * pl.absorbe - 0.09 * (st.T[i] - 20)) * dt;
          const T = st.ver ? st.ver[i] : st.T[i]; // al mirar el gráfico, el termómetro muestra ese instante
          tl.escribir(pl.rot, `${dec(T)} °C`);
          pl.termo.poner(0.05 + 0.9 * Math.max(0, Math.min(1, (T - 15) / 80)));
        });
        puntos.poner((i) => {
          if (!st.luz) return null;
          const pl = placas[i % 2], fila = (Math.floor(i / 2) % 3) - 1, f = (st.t * 0.55 + Math.floor(i / 6) / 10) % 1;
          const x0 = st.x + 0.9, x = x0 + f * (PLX - 0.5 - x0);
          return [x, 0.1 + f * (pl.y + fila * 0.6 - 0.1) + Math.sin(f * 30 - st.t * 6) * 0.12, 0.6, 0.07];
        });
        if ((st.luz || st.seg > 0) && st.seg < 60) { // el gráfico también muestra cómo se enfrían al apagar
          st.seg = Math.min(60, st.seg + dt * 2); st.muestra += dt;
          if (st.muestra > 0.1 || st.seg >= 60) { st.muestra = 0; g.poner(st.seg, st.T); }
          if (!st.listo && st.luz && st.seg > 16) { st.listo = true; fin.preguntar('vacio'); }
        }
        g.frase(st.seg >= 60 ? 'El gráfico llegó a 60 s. “Enfriar y borrar” parte de nuevo.'
          : st.luz ? 'La placa negra absorbe más: su temperatura sube más rápido.'
            : st.seg > 0 ? 'Sin lámpara, las dos se enfrían: también emiten radiación.' : 'Las dos placas están a la misma distancia de la lámpara.');
      },
      salir() { g.quitar(); },
    };
  };
}

const FORMAS = ['Conducción', 'Convección', 'Radiación'];

export function escenaTransferencia(app, grupo, inicial = 'conduccion') {
  let espera = 0;
  const caso = (id, n, q, ok, si, no) => ({
    id, q: `${n} de 4 · ${q}`, op: FORMAS, ok, si, no,
    alAcertar: n < 4 ? () => { clearTimeout(espera); espera = setTimeout(() => fin.preguntar(`c${n + 1}`), 3500); } : null,
  });
  // los logros siguen bajo “experimentos/conveccion”, donde ya estaban guardados
  const fin = cierre(app, 'experimentos/conveccion', [
    { id: 'sube', q: '¿Por qué sube el agua que está sobre el mechero?', op: ['Al calentarse se expande, queda menos densa y flota', 'La llama la empuja', 'Al calentarse pesa más'], ok: 0,
      si: 'La fría, más densa, baja a ocupar su lugar: se forma una corriente de convección.', no: 'Piense en qué flota: ¿algo más denso o menos denso?' },
    { id: 'vacio', q: 'No hay aire en la campana. ¿Cómo llegó el calor a las placas?', op: ['Por radiación', 'Por conducción', 'Por convección'], ok: 0,
      si: 'La conducción y la convección necesitan materia; la radiación no. Y la placa negra absorbe más.', no: '¿Cuál de las tres puede viajar sin materia?' },
    caso('c1', 1, 'El mango de metal de la olla se calienta.', 0, 'Conducción: la energía pasa de partícula en partícula por el metal.', '¿Se mueve el metal de un lado a otro?'),
    caso('c2', 2, 'El aire que calienta la estufa sube, circula y entibia toda la pieza.', 1, 'Convección: el aire caliente se mueve y lleva la energía.', 'Fíjese en que el aire mismo se desplaza.'),
    caso('c3', 3, 'El calor del Sol llega a la Tierra a través del espacio.', 2, 'Radiación: viaja como ondas y no necesita materia.', 'Entre el Sol y la Tierra casi no hay materia.'),
    caso('c4', 4, 'El agua que hierve se mueve desde el fondo hacia arriba.', 1, 'Convección: la de abajo se calienta, queda menos densa y sube.', 'El agua se mueve y lleva la energía consigo.'),
  ]);
  const esc = conPartes(app, grupo, [
    ['conduccion', 'Conducción', (tl, zona) => {
      fin.decir('Meta todos los objetos en el agua caliente y <b>prediga</b> cuál suelta primero la lenteja.');
      return escenaCalor(app, tl.raiz, zona);
    }],
    ['conveccion', 'Convección', conveccion(app, fin)],
    ['radiacion', 'Radiación', radiacion(app, fin)],
    ['comparar', 'Comparar', compararCalor(app, fin)],
  ], { titulo: 'Transferencia de calor', inicial });
  return { ...esc, salir() { clearTimeout(espera); esc.salir(); fin.quitar(); } };
}
