// Temperatura y calor: equilibrio térmico con gráfico en vivo, escalas °C · K · °F y aislantes
import * as THREE from 'three';
import { h, seccion, boton, segmentado, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { vidrio, agua } from './util.js';
import { grafico } from './grafico.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';

const FRIO = new THREE.Color('#2B6FE0'), CALIENTE = new THREE.Color('#E5484D');
const tono = (c, T) => c.copy(FRIO).lerp(CALIENTE, Math.max(0, Math.min(1, T / 100)));
const rapidez = (T) => Math.sqrt(Math.max(0, T + 273.15) / 293); // agitación relativa de las partículas

// partículas que vibran dentro de una caja: más rápido y más lejos mientras más temperatura
function enjambre(tl, n, x, y, ancho, alto) {
  const m = tl.basico({ color: '#FFFFFF' });
  const bolas = Array.from({ length: n }, (_, i) => {
    const col = Math.ceil(Math.sqrt(n * ancho / alto)), fil = Math.ceil(n / col);
    const bx = x - ancho / 2 + (i % col + 0.5) * ancho / col, by = y - alto / 2 + (Math.floor(i / col) + 0.5) * alto / fil;
    const b = tl.bola(0.15, m, bx, by, 0.2);
    return { b, bx, by, f: i * 1.7 };
  });
  let fase = 0;
  return (dt, T) => {
    const v = rapidez(T);
    fase += dt * 7 * v;
    tono(m.color, T);
    bolas.forEach(q => q.b.position.set(q.bx + Math.sin(fase + q.f) * 0.14 * v, q.by + Math.cos(fase * 1.3 + q.f * 2) * 0.14 * v, 0.2));
  };
}

function equilibrio(app, fin) {
  return (tl, zona) => {
    const C = 4.18 * 100 / 1000; // kJ por °C de cada 100 g de agua
    const st = { m: [1, 1], T0: [80, 20], T: [80, 20], juntos: false, seg: 0, muestra: 0 };
    const vid = tl.guardar(vidrio());
    const vasos = [0, 1].map(i => {
      const g = new THREE.Group(); tl.raiz.add(g);
      const caja = tl.caja(1, 3.2, 1.6, vid, 0, 0, 0, g); caja.renderOrder = 4;
      const liq = tl.guardar(agua('#4C9BE0', 0.25));
      const cont = tl.caja(1, 2.9, 1.5, liq, 0, -0.1, 0, g); cont.renderOrder = 3;
      return { g, caja, cont, liq, mover: null, rot: tl.cartel(' ', 0.52, 0, 2.3, 0), masa: tl.cartel(' ', 0.36, 0, -2.2, 0.6) };
    });
    const flechaQ = tl.cartel('calor →', 0.46, 0, 3.3, 0.4, { color: '#9A3412', fondo: '#FFEDE0', borde: '#F5B08A' });
    const g = grafico(tl, { ancho: 8.6, x: [0, 30], y: [0, 100], ejeX: 'segundos', ejeY: '°C', series: [{ nombre: 'A', color: '#E5484D' }, { nombre: 'B', color: '#2B6FE0' }] });
    g.malla.position.set(10.4, 0.3, 0);

    function armar() {
      const ancho = st.m.map(m => (m > 1 ? 4.4 : 2.4));
      const x = [-1, 1].map((s, i) => s * (ancho[i] / 2 + 0.05));
      vasos.forEach((v, i) => {
        const w = ancho[i];
        v.caja.scale.x = w; v.cont.scale.x = w - 0.12;
        if (v.mover) v.g.remove(...v.bolas);
        const antes = v.g.children.length;
        v.mover = enjambre({ basico: tl.basico, bola: (r, m, bx, by, bz) => tl.bola(r, m, bx, by, bz, v.g) }, 16 * st.m[i], 0, -0.1, w - 0.5, 2.5);
        v.bolas = v.g.children.slice(antes);
        v.x = x[i];
        tl.escribir(v.masa, `${i ? 'B' : 'A'}: ${st.m[i] * 100} g de agua`);
      });
    }
    function reiniciar() { st.T = [...st.T0]; st.seg = 0; st.juntos = false; g.limpiar(); fin.decir('Elija las temperaturas y las masas, y apriete <b>Juntar</b>.'); }
    const sel = (opciones, valor, alCambiar) => segmentado(opciones, valor, (v) => { alCambiar(+v); armar(); reiniciar(); });
    const calor = h('b', {}, '0,0 kJ');
    zona.append(
      texto('La <b>temperatura</b> mide qué tan agitadas están las partículas. El <b>calor</b> es la energía que pasa del cuerpo más caliente al más frío.'),
      seccion('Vaso A', sel([['100', '100 g'], ['300', '300 g']], '100', (v) => { st.m[0] = v / 100; }), sel([['80', '80 °C'], ['60', '60 °C']], '80', (v) => { st.T0[0] = v; })),
      seccion('Vaso B', sel([['100', '100 g'], ['300', '300 g']], '100', (v) => { st.m[1] = v / 100; }), sel([['20', '20 °C'], ['5', '5 °C']], '20', (v) => { st.T0[1] = v; })),
      h('div', { class: 'acciones' }, boton('Juntar', () => { st.juntos = true; fin.decir('Los vasos se tocan: mire las dos curvas.'); }, 'primario'), boton('Volver a empezar', () => reiniciar())),
      h('div', { class: 'leyenda' }, h('div', { class: 'ley' }, 'Calor que pasó de A a B', calor)),
      texto('Se supone que nada de calor se va al aire.', 'suave'));
    zona.querySelectorAll('.psec').forEach(s => { s.dataset.rotulo = ''; }); // “Vaso A” y “Vaso B” también en la barra de abajo
    armar(); reiniciar();
    let listo = false;
    const c = new THREE.Color();
    return {
      caja: () => cajaDe(-6, -3, 14.8, 4, 1),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        const Ca = st.m[0] * C, Cb = st.m[1] * C;
        if (st.juntos && st.seg < 30) {
          const Q = 0.13 * (st.T[0] - st.T[1]) * dt; // kJ
          st.T[0] -= Q / Ca; st.T[1] += Q / Cb;
          st.seg += dt * 2; st.muestra += dt;
          if (st.muestra > 0.15) { st.muestra = 0; g.punto(0, st.seg, st.T[0]); g.punto(1, st.seg, st.T[1]); g.pintar(); }
          if (Math.abs(st.T[0] - st.T[1]) < 0.6 && !listo) { listo = true; fin.preguntar(st.m[0] === st.m[1] ? 'pasa' : 'masa'); }
        }
        if (!st.juntos) listo = false;
        vasos.forEach((v, i) => {
          const meta = v.x + (st.juntos ? 0 : (i ? 0.9 : -0.9));
          v.g.position.x += (meta - v.g.position.x) * Math.min(1, dt * 6);
          v.mover(dt, st.T[i]);
          v.liq.color.copy(tono(c, st.T[i]));
          tl.escribir(v.rot, `${dec(st.T[i])} °C`);
          v.rot.position.x = v.masa.position.x = v.g.position.x;
        });
        flechaQ.visible = st.juntos && st.T[0] - st.T[1] > 0.6;
        ponerTexto(calor, `${dec(Ca * (st.T0[0] - st.T[0]))} kJ`);
      },
    };
  };
}

function escalas(app, fin) {
  return (tl, zona) => {
    const MIN = -273.15, MAX = 150;
    const st = { T: 20, arrastra: false, tocado: 0 };
    const Y0 = -3.2, Y1 = 3.4;
    const yDe = (T) => Y0 + (T - MIN) / (MAX - MIN) * (Y1 - Y0);
    const vid = tl.guardar(vidrio());
    tl.cil(0.42, Y1 - Y0 + 0.5, vid, -3, (Y0 + Y1) / 2, 0).renderOrder = 4;
    const rojo = tl.mat({ color: '#E5484D', roughness: 0.3 });
    tl.bola(0.75, rojo, -3, Y0 - 0.5, 0);
    const columna = tl.cil(0.22, 1, rojo, -3, Y0, 0);
    [[MIN, 'Cero absoluto: −273 °C = 0 K'], [0, 'El agua se congela: 0 °C = 273 K = 32 °F'], [100, 'El agua hierve: 100 °C = 373 K = 212 °F']].forEach(([T, t]) => {
      tl.caja(1.2, 0.05, 0.3, tl.mat({ color: '#5B667A' }), -3, yDe(T), 0.4);
      tl.cartel(t, 0.34, -7, yDe(T), 0);
    });
    const toque = tl.caja(2, Y1 - Y0 + 1.6, 1.4, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), -3, (Y0 + Y1) / 2 - 0.2, 0);
    const rot = tl.cartel(' ', 0.62, 1.6, 3.4, 0);
    tl.caja(5.4, 4.4, 1.2, vid, 2.2, -0.2, 0).renderOrder = 4;
    const mover = enjambre(tl, 30, 2.2, -0.2, 4.6, 3.6);
    tl.cartel('Partículas de un gas', 0.36, 2.2, -2.95, 0);

    const desliza = h('input', { type: 'range', min: String(MIN), max: String(MAX), step: '0.05', value: '20', 'aria-label': 'Temperatura', style: { width: '190px', accentColor: 'var(--vivo)' } });
    desliza.addEventListener('input', () => poner(+desliza.value));
    const tabla = h('div', { class: 'leyenda' });
    zona.append(
      texto('Tres escalas miden lo mismo. En ciencias se usa el <b>kelvin</b>, que parte en el cero absoluto.'),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Temperatura'), desliza, boton('0 °C', () => poner(0)), boton('100 °C', () => poner(100)), boton('0 K', () => poner(MIN))),
      tabla,
      texto('K = °C + 273,15 &nbsp;·&nbsp; °F = °C · 1,8 + 32', 'suave'),
      texto('También puede arrastrar el termómetro.', 'suave'));
    function poner(T) {
      st.T = Math.max(MIN, Math.min(MAX, T));
      desliza.value = String(st.T);
      const K = st.T + 273.15, F = st.T * 1.8 + 32;
      tabla.innerHTML = '';
      const d = st.T < -270 ? 2 : 1; // cerca del cero absoluto se muestran los dos decimales
      [['Celsius', `${dec(st.T, d)} °C`], ['Kelvin', `${dec(K, d)} K`], ['Fahrenheit', `${dec(F)} °F`]].forEach(([a, b]) => tabla.append(h('div', { class: 'ley' }, a, h('b', {}, b))));
      tl.escribir(rot, `${dec(st.T, 0)} °C · ${dec(K, 0)} K · ${dec(F, 0)} °F`);
      if (st.T <= MIN + 2) fin.preguntar('cero');
    }
    poner(20);
    fin.decir('Cambie la temperatura y mire las partículas. ¿Qué pasa en <b>0 K</b>?');
    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    const arrastrar = (ray) => { if (ray.ray.intersectPlane(P, p)) poner(MIN + (p.y - Y0) / (Y1 - Y0) * (MAX - MIN)); };
    return {
      caja: () => cajaDe(-10.4, -4.6, 5.4, 4.2, 1),
      alPasar: (ray) => ray.intersectObject(toque, false).length > 0,
      alPresionar(ray) { if (!ray.intersectObject(toque, false).length) return false; st.arrastra = true; arrastrar(ray); return true; },
      alArrastrar(ray) { if (st.arrastra) arrastrar(ray); },
      alSoltar() { st.arrastra = false; },
      actualizar(dt) {
        const alto = Math.max(0.02, yDe(st.T) - Y0 + 0.2);
        columna.scale.y = alto; columna.position.y = Y0 - 0.2 + alto / 2;
        mover(dt, st.T);
      },
    };
  };
}

const VASOS = [
  { n: 'Lata de metal', k: 0.14, color: '#AEB6C2', met: 0.85, rug: 0.3 },
  { n: 'Taza de loza', k: 0.07, color: '#F4EFE6', met: 0, rug: 0.35 },
  { n: 'Vaso de plumavit', k: 0.02, color: '#FFFFFF', met: 0, rug: 1 },
];

function aislantes(app, fin) {
  return (tl, zona) => {
    const st = { T: [80, 80, 80], tapa: false, muestra: 0, listo: false };
    const vid = tl.guardar(vidrio());
    const vasos = VASOS.map((v, i) => {
      const x = -6.6 + i * 3.6;
      const m = tl.mat({ color: v.color, metalness: v.met, roughness: v.rug, side: THREE.DoubleSide });
      tl.cil(1.2, 2.4, m, x, -1, 0, undefined, { rb: 0.95, abierto: true });
      tl.cil(0.95, 0.12, m, x, -2.2, 0);
      const liq = tl.mat({ color: '#E5484D', roughness: 0.2 });
      tl.cil(1.08, 0.1, liq, x, -0.05, 0);
      const tapa = tl.cil(1.28, 0.18, tl.mat({ color: '#8C5A2B', roughness: 0.8 }), x, 0.29, 0);
      tapa.visible = false;
      tl.cartel(v.n, 0.38, x, -2.75, 0.8);
      return { ...v, x, liq, tapa, rot: tl.cartel('80,0 °C', 0.48, x, 1.05, 0.4) };
    });
    vid.side = THREE.DoubleSide;
    const g = grafico(tl, { ancho: 8.6, x: [0, 30], y: [20, 80], ejeX: 'minutos', ejeY: '°C', series: [{ nombre: 'Metal', color: '#8C9BB8' }, { nombre: 'Loza', color: '#C9873F' }, { nombre: 'Plumavit', color: '#1E6BFF' }] });
    g.malla.position.set(8.4, -0.5, 0);

    const rep = reproductor({ pasos: [{ t: 'Dejar enfriar 30 minutos', dur: 9 }], accion: { texto: 'Dejar enfriar', icono: IC.play } });
    zona.append(
      texto('Un <b>aislante térmico</b> dificulta el paso del calor. Los tres vasos parten con agua a 80 °C en una sala a 20 °C.'),
      h('div', { 'data-dock': '' }, rep),
      seccion('Tapas', segmentado([['no', 'Sin tapa'], ['si', 'Con tapa']], 'no', (v) => { st.tapa = v === 'si'; vasos.forEach(q => { q.tapa.visible = st.tapa; }); rep.reiniciar(); })),
      texto('Antes de partir, prediga cuál mantendrá mejor el calor. El tiempo va acelerado.', 'suave'));
    fin.decir('Prediga: ¿qué vaso mantendrá el agua más caliente? Luego apriete <b>Dejar enfriar</b>.');
    let previo = -1;
    const c = new THREE.Color();
    return {
      caja: () => cajaDe(-8.2, -3.4, 13, 2.8, 1.2),
      actualizar(dt) {
        const e = rep.actualizar(dt);
        const min = 30 * e.t / e.total;
        if (e.t < previo || (e.nuevo && previo > 0)) { g.limpiar(); st.listo = false; st.muestra = 0; }
        vasos.forEach((v, i) => {
          st.T[i] = 20 + 60 * Math.exp(-v.k * (st.tapa ? 0.6 : 1) * min);
          v.liq.color.copy(tono(c, st.T[i]));
          tl.escribir(v.rot, `${dec(st.T[i])} °C`);
        });
        if (min - st.muestra >= 0.5 || (e.fin && st.muestra < 30) || (min > 0 && previo <= 0)) {
          st.muestra = min;
          st.T.forEach((T, i) => g.punto(i, min, T));
          g.pintar();
        }
        previo = e.t;
        if (e.fin && !st.listo) { st.listo = true; fin.preguntar('aisla'); }
      },
    };
  };
}

export function escenaTemperatura(app, grupo) {
  const fin = cierre(app, 'experimentos/temperatura', [
    { id: 'pasa', q: '¿Por qué terminan los dos vasos a la misma temperatura?', op: ['Pasa calor del caliente al frío hasta que se igualan', 'Pasa “frío” del vaso B al A', 'Los dos ganan calor'], ok: 0,
      si: 'Eso es el equilibrio térmico: desde ahí ya no hay transferencia neta de calor.', no: 'Mire las curvas: una baja mientras la otra sube.' },
    { id: 'masa', q: 'Con masas distintas, ¿a qué temperatura quedó más cerca el final?', op: ['A la del vaso con más agua', 'A la del vaso con menos agua', 'Justo al medio'], ok: 0,
      si: 'A igual temperatura, más masa significa más energía térmica: temperatura y calor no son lo mismo.', no: 'Compare el valor final con las dos temperaturas iniciales.' },
    { id: 'cero', q: '¿Qué significa 0 K (cero absoluto)?', op: ['La temperatura más baja posible: agitación mínima', 'La temperatura en que se congela el agua', 'Que no hay partículas'], ok: 0,
      si: 'No se puede bajar más. Equivale a −273,15 °C.', no: 'Mire qué pasa con las partículas al bajar la temperatura.' },
    { id: 'aisla', q: '¿Qué hace un buen aislante térmico?', op: ['Dificulta el paso del calor', 'Produce calor', 'Atrae el frío'], ok: 0,
      si: 'El plumavit está lleno de aire atrapado, que conduce muy mal y no puede hacer convección.', no: 'Los vasos no producen energía: solo dejan salir más o menos.' },
  ]);
  const esc = conPartes(app, grupo, [['equilibrio', 'Equilibrio', equilibrio(app, fin)], ['escalas', 'Escalas', escalas(app, fin)], ['aislantes', 'Aislantes', aislantes(app, fin)]], { titulo: 'Temperatura y calor' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
