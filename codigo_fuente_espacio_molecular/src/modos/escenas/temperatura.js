// Temperatura y calor: equilibrio térmico con gráfico en vivo, escalas °C · K · °F y aislantes
import * as THREE from 'three';
import { crearChoques, crearApartar } from '../../choques3d_calc.js';
import { h, seccion, boton, segmentado, reproductor, ponerTexto, IC } from '../../ui.js';
import { bloqueCalculo, ponerCalculo, D, cociente, producto, suma } from '../../notacion_vista.js';
import { texto } from '../comun.js';
import { vidrio, conFondo, azar } from '../../arte3d.js';
import { vasoPrecipitado, termometro, taza, velo, mesa, bolitasSueltas, enLiquido, cajita, juntar, torno } from '../../piezas.js';
import { graficoVivo } from './grafico_vivo.js';
import { estado, tau, duracion, calorTotal } from './calor_calc.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';

const FRIO = new THREE.Color('#2B6FE0'), CALIENTE = new THREE.Color('#E5484D');
const tono = (c, T) => c.copy(FRIO).lerp(CALIENTE, Math.max(0, Math.min(1, T / 100)));
const rapidez = (T) => Math.sqrt(Math.max(0, T + 273.15) / 293); // agitación relativa de las partículas

// Dos vasos chicos sobre el gráfico, con el color de su temperatura: al juntarlos (corre la simulación) se unen y sus
// colores se mezclan hasta quedar iguales.
let vasitosN = 0;
function vasitos() {
  const NSV = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, padre) => { const e = document.createElementNS(NSV, tag); for (const k in a) e.setAttribute(k, a[k]); if (padre) padre.append(e); return e; };
  const svg = mk('svg', { class: 'gv-vasos', viewBox: '0 0 200 50', 'aria-hidden': 'true' });
  const id = `gvMezcla${++vasitosN}`;
  const gr = mk('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 56, x2: 144, y1: 0, y2: 0 }, mk('defs', {}, svg));
  const paradas = [0, 1, 2, 3].map(() => mk('stop', {}, gr));
  const liqA = mk('rect', { y: 20, width: 40, height: 20, rx: 2 }, svg), liqB = mk('rect', { y: 20, width: 40, height: 20, rx: 2 }, svg);
  const vasoA = mk('rect', { class: 'gv-vaso', y: 8, width: 44, height: 34, rx: 5 }, svg), vasoB = mk('rect', { class: 'gv-vaso', y: 8, width: 44, height: 34, rx: 5 }, svg);
  const tA = mk('text', { class: 'gv-vaso-t', y: 6 }, svg), tB = mk('text', { class: 'gv-vaso-t', y: 6 }, svg);
  tA.textContent = 'A'; tB.textContent = 'B';
  let junto = 0; const cA = new THREE.Color(), cB = new THREE.Color();
  const hex = (c) => `#${c.getHexString()}`;
  return {
    svg,
    poner(T, va, avance, masas, dt) {
      junto += ((va ? 1 : 0) - junto) * Math.min(1, dt * 5);
      const xA = 36 + 20 * junto, xB = 120 - 20 * junto; // al juntarlos quedan pegados, como un solo vaso
      tono(cA, T[0]); tono(cB, T[1]);
      const u = Math.max(0, Math.min(1, avance));
      const a = junto > 0.5 ? 0.5 - 0.45 * u : 0.5, b = junto > 0.5 ? 0.5 + 0.45 * u : 0.5;
      [[0, hex(cA)], [a, hex(cA)], [b, hex(cB)], [1, hex(cB)]].forEach(([o, c], i) => { paradas[i].setAttribute('offset', String(o)); paradas[i].setAttribute('stop-color', c); });
      const mezcla = junto > 0.5;
      const alto = (m) => (m > 1 ? 26 : 14);
      [[vasoA, liqA, tA, xA, 0, masas[0]], [vasoB, liqB, tB, xB, 1, masas[1]]].forEach(([vaso, liq, t, x, i, m]) => {
        vaso.setAttribute('x', x.toFixed(1)); liq.setAttribute('x', (x + 2).toFixed(1)); t.setAttribute('x', (x + 22).toFixed(1));
        liq.setAttribute('height', alto(m)); liq.setAttribute('y', 40 - alto(m)); liq.setAttribute('fill', mezcla ? `url(#${id})` : hex(i ? cB : cA));
      });
    },
  };
}

// partículas del agua: cada una se agita en torno a su lugar, más rápido y más lejos mientras más temperatura.
// Todas en una sola malla y pintadas después del líquido: se cuentan a simple vista
function enjambre(tl, n, x, y, ancho, alto, padre) {
  const m = enLiquido(tl.mat({ color: '#FFFFFF', roughness: 0.35 }));
  const col = Math.ceil(Math.sqrt(n * ancho / alto)), fil = Math.ceil(n / col), bolas = bolitasSueltas(tl, n, m, padre);
  // unas un poco más adelante que sus vecinas: así tienen espacio para agitarse sin meterse una en otra
  const lugar = Array.from({ length: n }, (_, i) => [x - ancho / 2 + (i % col + 0.5) * ancho / col, y - alto / 2 + (Math.floor(i / col) + 0.5) * alto / fil, i * 1.7, (i % col + Math.floor(i / col)) % 2 ? 0.38 : 0.02]);
  const p = lugar.map(() => ({ x: 0, y: 0, z: 0 })), apartar = crearApartar(p, 0.15);
  let fase = 0;
  return (dt, T) => {
    const v = rapidez(T);
    fase += dt * 7 * v;
    tono(m.color, T);
    lugar.forEach(([bx, by, f, z], i) => { p[i].x = bx + Math.sin(fase + f) * 0.14 * v; p[i].y = by + Math.cos(fase * 1.3 + f * 2) * 0.14 * v; p[i].z = z; });
    apartar();
    bolas.poner((i) => [p[i].x, p[i].y, p[i].z, 0.15]);
  };
}
// partículas de un gas: van libres por todo el envase y rebotan en las paredes y entre ellas. A 0 K quedan quietas donde estaban
function gasLibre(tl, n, [w, a, d], padre) {
  const m = tl.mat({ color: '#FFFFFF', roughness: 0.35 }), bolas = bolitasSueltas(tl, n, m, padre), R = 0.15;
  const hasta = [w / 2 - R, a / 2 - R, d / 2 - R], az = azar(41);
  const q = Array.from({ length: n }, () => { const v = [0, 1, 2].map(() => az() * 2 - 1), V = (0.8 + 0.5 * az()) / Math.hypot(...v), p = hasta.map((L) => (az() * 2 - 1) * L);
    return { p: { x: p[0], y: p[1], z: p[2] }, v: { x: v[0] * V, y: v[1] * V, z: v[2] * V }, m: 1, bolas: [[0, 0, 0, R]] }; });
  const pared = (s) => ({ x: s * w / 2, y: s * a / 2, z: s * d / 2 }), choques = crearChoques({ cuerpos: q, min: pared(-1), max: pared(1) });
  choques.acomodar();
  return (dt, T) => {
    choques.avanzar(dt * 2.6 * rapidez(T));
    tono(m.color, T);
    bolas.poner((i) => [q[i].p.x, q[i].p.y, q[i].p.z, R]);
  };
}

// el reproductor, la lectura con el mouse en pausa y el gráfico comparten el mismo reloj: `x` es el eje del gráfico
function relojGrafico(rep, largo) {
  let antes = null; // instante que había antes de mirar el gráfico
  return {
    explorar(x) {
      const e = rep.estado();
      if (e.andando) return;
      if (antes === null) antes = e.t;
      rep.fijar(Math.max(0.001, x / largo() * e.total)); // 0 sería “sin empezar” y borraría las curvas
    },
    salir() { if (antes === null) return; rep.fijar(antes); antes = null; },
    puede: () => !rep.estado().andando,
    olvidar() { antes = null; },
  };
}

const DURA = 14; // segundos que dura el equilibrio a ×1, con cualquier masa y temperatura

function equilibrio(app, fin) {
  return (tl, zona) => {
    const st = { m: [1, 1], T0: [80, 20], T: [80, 20], listo: false, fase: 0, previo: null };
    const masas = () => [st.m[0] * 100, st.m[1] * 100];
    const largo = () => duracion(...masas()); // minutos del esquema que cubre la animación
    const SUELO = -1.6, RADIO = { 1: 1.2, 3: 2.08 }, NIVEL = 2.75; // a igual altura, tres veces el agua: el radio crece √3
    mesa(tl, { ancho: 10.6, fondo: 3.6, alto: 0.26, y: SUELO });
    // cada lado tiene sus dos vasos listos (100 y 300 g) y se muestra el que toca
    const vasos = [0, 1].map(i => {
      const g = new THREE.Group(); tl.raiz.add(g);
      const de = {};
      for (const m of [1, 3]) {
        const r = RADIO[m], v = vasoPrecipitado(tl, { r, alto: 3.4, y: SUELO, padre: g, opacidad: 0.3, pico: i ? 1.7 : -1.7 });
        v.liq.nivel(NIVEL); v.liq.malla.visible = true;
        const lado = i ? 1 : -1, termo = termometro(tl, { x: lado * r * 0.5, y: 0.2, z: -r * 0.35, r: 0.085, alto: 4, padre: v.g }); termo.g.rotation.z = -lado * 0.1;
        de[m] = { ...v, r, termo, mover: enjambre(tl, 16 * m, 0, 1.45, 2 * r - 0.62, 2.3, v.g) };
      }
      return { g, de, rot: tl.cartel(' ', 0.52, 0, 2.15, 0), masa: tl.cartel(' ', 0.36, 0, -2.3, 1.2) };
    });
    // la flecha del calor: más gruesa mientras mayor es la diferencia de temperatura
    const flecha = new THREE.Group(); flecha.position.set(0, 3.2, 0.4); tl.raiz.add(flecha);
    const naranjo = tl.mat({ color: '#F08A24', emissive: '#B4411A', emissiveIntensity: 0.35, roughness: 0.4 });
    const palo = tl.cil(1, 2, naranjo, -0.3, 0, 0, flecha); palo.rotation.z = Math.PI / 2;
    const cabeza = tl.cil(0, 0.7, naranjo, 1.05, 0, 0, flecha, { rb: 1 }); cabeza.rotation.z = -Math.PI / 2;
    const flechaQ = tl.cartel('calor →', 0.46, 0, 3.95, 0.4, { color: '#9A3412', fondo: '#FFEDE0', borde: '#F5B08A' });
    // energía que cruza la pared común: una partícula golpea a la del otro lado
    const chispas = Array.from({ length: 12 }, (_, i) => ({ y: SUELO + 0.35 + (i % 6) * 0.4 + (i > 5 ? 0.2 : 0), f: i / 12 })), chispa = bolitasSueltas(tl, 12, enLiquido(tl.basico({ color: '#FF8A1F' })));
    chispa.malla.renderOrder = 5;

    const rep = reproductor({ pasos: [{ t: 'Juntar los vasos', dur: DURA }], accion: { texto: 'Juntar', icono: IC.play } });
    const reloj = relojGrafico(rep, largo);
    const g = graficoVivo(app, {
      titulo: 'Temperatura de cada vaso', ejeX: 'minutos (tiempo acelerado)', x: [0, largo()], y: [0, 100], diferencia: true, grande: true,
      series: [{ nombre: 'A', color: '#D63A40' }, { nombre: 'B', color: '#2563D9' }],
      prediccion: { texto: '¿A qué temperatura cree que terminan?' },
      alExplorar: reloj.explorar, alSalir: reloj.salir, puedeExplorar: reloj.puede,
    });
    const vs = vasitos(); g.encima(vs.svg);
    const calor = h('b', {}, '0,0 kJ');
    const total = h('b', {}, '—');
    const bTf = bloqueCalculo(null);
    // temperatura final del equilibrio (sin pérdidas): (mA·TA + mB·TB) ÷ (mA + mB), con la notación de Ajustes
    function calcularTf() {
      const [mA, mB] = masas();
      ponerCalculo(bTf, cociente(suma(producto(D(mA, 'g'), D(st.T0[0], '°C')), producto(D(mB, 'g'), D(st.T0[1], '°C'))), suma(D(mA, 'g'), D(mB, 'g'))),
        { d: 1, titulo: 'Temperatura final (sin pérdidas)' });
    }

    function armar() {
      vasos.forEach((v, i) => {
        for (const m in v.de) v.de[m].g.visible = +m === st.m[i];
        v.es = v.de[st.m[i]];
        v.x = (i ? 1 : -1) * (v.es.r + 0.04);
        tl.escribir(v.masa, `${i ? 'B' : 'A'}: ${st.m[i] * 100} g de agua`);
      });
    }
    function limpiar() {
      st.T = [...st.T0]; st.listo = false; reloj.olvidar(); calcularTf();
      g.limpiar(); g.fijarRango([0, largo()]); g.predecir(true);
      fin.decir('Elija masas y temperaturas, <b>prediga</b> en el gráfico y apriete <b>Juntar</b>.');
    }
    const sel = (opciones, valor, alCambiar) => segmentado(opciones, valor, (v) => { alCambiar(+v); armar(); rep.reiniciar(); limpiar(); });
    zona.append(
      texto('La <b>temperatura</b> mide qué tan agitadas están las partículas. El <b>calor</b> es la energía que pasa del cuerpo más caliente al más frío.'),
      seccion('Vaso A', sel([['100', '100 g'], ['300', '300 g']], '100', (v) => { st.m[0] = v / 100; }), sel([['80', '80 °C'], ['60', '60 °C']], '80', (v) => { st.T0[0] = v; })),
      seccion('Vaso B', sel([['100', '100 g'], ['300', '300 g']], '100', (v) => { st.m[1] = v / 100; }), sel([['20', '20 °C'], ['5', '5 °C']], '20', (v) => { st.T0[1] = v; })),
      h('div', { 'data-dock': '' }, rep),
      h('div', { class: 'leyenda' }, h('div', { class: 'ley' }, 'Calor que pasó de A a B', calor), h('div', { class: 'ley' }, 'Calor total al equilibrarse', total)),
      bTf,
      texto('El color indica la temperatura; las partículas no cambian de color ni de tamaño: solo se mueven más.', 'suave'),
      texto('Se supone que nada de calor se va al aire. El tiempo va acelerado.', 'suave'));
    zona.querySelectorAll('.psec').forEach(s => { s.dataset.rotulo = ''; }); // “Vaso A” y “Vaso B” también en la barra de abajo
    armar(); limpiar();
    const c = new THREE.Color();

    function contar(e, s, junto) {
      const dif = s.A - s.B, dif0 = st.T0[0] - st.T0[1];
      if (!junto) return 'Antes de juntar: arrastre la línea y prediga a qué temperatura terminan.';
      if (e.fin) {
        const p = g.prediccion();
        if (p === null) return 'Equilibrio: prácticamente la misma temperatura. Ya no pasa calor neto.';
        const error = Math.abs(p - s.Tf);
        return `Equilibrio en ${dec(s.Tf)} °C. Usted predijo ${Math.round(p)} °C: ${error <= 3 ? '¡muy cerca!' : `quedó a ${dec(error)} °C.`}`;
      }
      return dif < dif0 * 0.35 ? 'Cada vez más lento: queda poca diferencia.' : 'A entrega energía y B la recibe.';
    }

    return {
      caja: () => cajaDe(-5.1, -2.7, 5.1, 4.35, 1), // lo justo para dos vasos de 300 g: así se ven grandes
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20);
        const e = rep.actualizar(dt);
        const [mA, mB] = masas(), junto = !e.nuevo;
        const t = largo() * e.t / e.total;
        const s = estado(t, mA, st.T0[0], mB, st.T0[1]);
        st.T = [s.A, s.B];
        // al volver al principio (↺) o repetir desde el final, las curvas parten de nuevo
        if (st.previo && ((e.nuevo && !st.previo.nuevo) || (e.andando && st.previo.fin))) limpiar();
        st.previo = e;
        g.predecir(!junto);
        g.poner(junto ? t : 0, st.T);
        g.marcaFinal(e.fin ? s.Tf : null);
        g.frase(contar(e, s, junto));
        const dif = s.A - s.B, parte = dif / (st.T0[0] - st.T0[1]); // 1 al partir, casi 0 al final
        vs.poner(st.T, junto, 1 - parte, st.m, dt);
        vasos.forEach((v, i) => {
          const meta = v.x + (junto ? 0 : (i ? 0.9 : -0.9));
          v.g.position.x += (meta - v.g.position.x) * Math.min(1, dt * 6);
          v.es.mover(dt, st.T[i]); v.es.termo.poner((st.T[i] + 10) / 120);
          v.es.liq.mat.color.copy(tono(c, st.T[i]));
          tl.escribir(v.rot, `${dec(st.T[i])} °C`);
          v.rot.position.x = v.masa.position.x = v.g.position.x;
        });
        const pasa = junto && !e.fin && dif > 0.6;
        flecha.visible = flechaQ.visible = pasa;
        const grosor = 0.05 + 0.24 * parte;
        palo.scale.x = palo.scale.z = grosor; cabeza.scale.x = cabeza.scale.z = 0.16 + 0.34 * parte;
        if (e.andando) st.fase += dt;
        const cuantas = Math.ceil(chispas.length * parte);
        chispa.poner((i) => {
          if (!pasa || i >= cuantas) return null;
          const q = chispas[i], k = (st.fase * 0.9 + q.f) % 1;
          return [-0.55 + 1.1 * k, q.y, 0, 0.11 * Math.sin(Math.PI * k) + 0.02];
        });
        ponerTexto(calor, `${dec(s.Q)} kJ`);
        ponerTexto(total, e.fin ? `${dec(calorTotal(mA, st.T0[0], mB, st.T0[1]))} kJ` : '—');
        if (e.fin && !st.listo) { st.listo = true; fin.preguntar(st.m[0] === st.m[1] ? 'pasa' : 'masa'); }
      },
      salir() { g.quitar(); },
    };
  };
}

function escalas(app, fin) {
  return (tl, zona) => {
    const MIN = -273.15, MAX = 150;
    const st = { T: 20, arrastra: false, tocado: 0 };
    const Y0 = -3.2, Y1 = 3.4;
    const yDe = (T) => Y0 + (T - MIN) / (MAX - MIN) * (Y1 - Y0);
    // la columna va justo de Y0 (cero absoluto) a Y1; una raya cada 50 °C, sin números
    const RT = 0.42, termo = termometro(tl, { x: -3, y: Y0 - RT * 2.6, r: RT, alto: Y1 - Y0 + RT * 4.8, marcas: [-250, -200, -150, -100, -50, 0, 50, 100, 150].map((T) => (T - MIN) / (MAX - MIN)) });
    [[MIN, 'Cero absoluto: −273 °C = 0 K'], [0, 'El agua se congela: 0 °C = 273 K = 32 °F'], [100, 'El agua hierve: 100 °C = 373 K = 212 °F']].forEach(([T, t]) => {
      tl.cartel(t, 0.34, -7, yDe(T), 0);
    });
    tl.malla(tl.guardar(juntar([MIN, 0, 100].map((T) => [torno([[RT + 0.02, -0.035], [RT + 0.13, -0.035], [RT + 0.13, 0.035], [RT + 0.02, 0.035], [RT + 0.02, -0.035]]), [-3, yDe(T), 0]]))), tl.mat({ color: '#5B667A', roughness: 0.5 }));
    const toque = tl.caja(2, Y1 - Y0 + 1.6, 1.4, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), -3, (Y0 + Y1) / 2 - 0.2, 0);
    const rot = tl.cartel(' ', 0.62, 1.6, 3.4, 0);
    const envase = new THREE.Group(); envase.position.set(2.2, -0.2, 0); tl.raiz.add(envase);
    const caja = conFondo(tl.malla(tl.guardar(cajita(5.4, 4.4, 2, 0.3)), tl.guardar(vidrio()), 0, 0, 0, envase)); caja.renderOrder = 4;
    const mover = gasLibre(tl, 30, [5.1, 4.1, 1.7], envase);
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
      caja: () => cajaDe(-10.4, -4.4, 5.3, 4.3, 1),
      alPasar: (ray) => ray.intersectObject(toque, false).length > 0,
      alPresionar(ray) { if (!ray.intersectObject(toque, false).length) return false; st.arrastra = true; arrastrar(ray); return true; },
      alArrastrar(ray) { if (st.arrastra) arrastrar(ray); },
      alSoltar() { st.arrastra = false; },
      actualizar(dt) {
        termo.poner((st.T - MIN) / (MAX - MIN));
        mover(dt, st.T);
      },
    };
  };
}

const VASOS = [
  { n: 'Lata de metal', forma: 'lata', k: 0.14, color: '#AEB6C2', met: 0.85, rug: 0.3 },
  { n: 'Taza de loza', forma: 'loza', k: 0.07, color: '#F4EFE6', met: 0, rug: 0.35 },
  { n: 'Vaso de plumavit', forma: 'plumavit', k: 0.02, color: '#FFFFFF', met: 0, rug: 1 },
];

function aislantes(app, fin) {
  return (tl, zona) => {
    const st = { T: [80, 80, 80], tapa: false, listo: false };
    const SUELO = -2.26, R = 1.2, ALTO = 2.4;
    mesa(tl, { ancho: 10.8, fondo: 3.6, alto: 0.26, x: -3, y: SUELO, apoyos: VASOS.map((_, i) => [(i - 1) * 3.6, 0, R * 0.95]) });
    const geoTapa = tl.guardar(torno([[0, 0], [1.24, 0], [1.3, 0.05], [1.3, 0.13], [1.2, 0.2], [0.3, 0.26], [0.16, 0.28], [0.14, 0.36], [0.24, 0.44], [0.22, 0.54], [0, 0.58]])), matTapa = tl.mat({ color: '#8C5A2B', roughness: 0.8 });
    const vasos = VASOS.map((v, i) => {
      const x = -6.6 + i * 3.6;
      const t = taza(tl, { forma: v.forma, r: R, alto: ALTO, x, y: SUELO, material: tl.mat({ color: v.color, metalness: v.met, roughness: v.rug }), opacidad: 0.62 });
      t.liq.nivel(ALTO - 0.32);
      const tapa = tl.malla(geoTapa, matTapa, x, SUELO + ALTO + 0.01, 0);
      tapa.visible = false;
      // los tres echan el mismo vapor al partir: cuál se enfría antes lo dice la medición
      const vapor = velo(tl, { x, y: SUELO + ALTO, ancho: 1.3, alto: 1.5, r: 0.4, semilla: 9 });
      tl.cartel(v.n, 0.38, x, -2.75, 0.8);
      return { ...v, x, liq: t.liq.mat, tapa, vapor, rot: tl.cartel('80,0 °C', 0.48, x, 1.2, 0.4) };
    });
    const rep = reproductor({ pasos: [{ t: 'Dejar enfriar 30 minutos', dur: 9 }], accion: { texto: 'Dejar enfriar', icono: IC.play } });
    const reloj = relojGrafico(rep, () => 30);
    const g = graficoVivo(app, {
      titulo: 'Temperatura del agua', ejeX: 'minutos (tiempo acelerado)', x: [0, 30], y: [20, 80],
      series: [{ nombre: 'Metal', color: '#64748B' }, { nombre: 'Loza', color: '#A8651F' }, { nombre: 'Plumavit', color: '#1D5FD6' }],
      alExplorar: reloj.explorar, alSalir: reloj.salir, puedeExplorar: reloj.puede,
    });
    const limpiar = () => { st.listo = false; reloj.olvidar(); g.limpiar(); };
    zona.append(
      texto('Un <b>aislante térmico</b> dificulta el paso del calor. Los tres vasos parten con agua a 80 °C en una sala a 20 °C.'),
      h('div', { 'data-dock': '' }, rep),
      seccion('Tapas', segmentado([['no', 'Sin tapa'], ['si', 'Con tapa']], 'no', (v) => { st.tapa = v === 'si'; vasos.forEach(q => { q.tapa.visible = st.tapa; }); rep.reiniciar(); limpiar(); })),
      texto('Antes de partir, prediga cuál mantendrá mejor el calor. El tiempo va acelerado.', 'suave'));
    fin.decir('Prediga: ¿qué vaso mantendrá el agua más caliente? Luego apriete <b>Dejar enfriar</b>.');
    let previo = null, reloj3d = 0;
    const c = new THREE.Color();
    return {
      caja: () => cajaDe(-8.4, -3.1, 2.4, 1.7, 1.2),
      actualizar(dt) {
        const e = rep.actualizar(dt); reloj3d += dt;
        const min = 30 * e.t / e.total;
        if (previo && ((e.nuevo && !previo.nuevo) || (e.andando && previo.fin))) limpiar();
        previo = e;
        vasos.forEach((v, i) => {
          st.T[i] = 20 + 60 * Math.exp(-v.k * (st.tapa ? 0.6 : 1) * min);
          v.liq.color.copy(tono(c, st.T[i])); v.vapor.vivir(reloj3d, st.tapa ? 0 : Math.max(0, (st.T[i] - 30) / 50));
          tl.escribir(v.rot, `${dec(st.T[i])} °C`);
        });
        g.poner(e.nuevo ? 0 : min, st.T);
        g.frase(e.nuevo ? 'La curva que baja más lento es la del vaso que mejor aísla.' : e.fin ? 'El plumavit es el que dejó salir menos calor.' : 'Mientras más baja la curva, más calor se ha escapado.');
        if (e.fin && !st.listo) { st.listo = true; fin.preguntar('aisla'); }
      },
      salir() { g.quitar(); },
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
