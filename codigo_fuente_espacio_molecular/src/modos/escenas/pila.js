// OA 9 · Pilas y baterías: la pila de zinc y cobre (con puente salino) y las pilas de limón, sueltas y en serie.
// Los electrones van por el cable del zinc al cobre. Todo sale del tiempo del reproductor.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, dec, v3 } from './taller.js';
import { montar, atomo, vaso, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { PILAS, V_LED, V_LIMON, enciende, masas, MOL_EJEMPLO } from './energia_calc.js';
import { bloqueCalculo, ponerCalculo, D, producto } from '../../notacion_vista.js';

const PASOS = [{ t: 'Se conecta', dur: 3 }, { t: 'Corren los electrones', dur: 4 }, { t: 'Pasa el tiempo', dur: 5 }];

// bolitas que recorren un camino; poner(fase, visible)
function viajeros(tl, g, camino, n, m, r = 0.12) {
  const pts = camino.map((p) => v3(...p));
  const largos = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = largos.reduce((a, b) => a + b, 0);
  const bolas = Array.from({ length: n }, () => tl.bola(r, m, 0, 0, 0, g));
  return (fase, visible) => bolas.forEach((b, i) => {
    b.visible = visible;
    let s = ((fase + i / n) % 1) * total, j = 0;
    while (j < largos.length - 1 && s > largos[j]) s -= largos[j++];
    b.position.lerpVectors(pts[j], pts[j + 1], Math.min(1, s / largos[j]));
  });
}
const cables = (tl, g, camino, m) => { for (let i = 0; i < camino.length - 1; i++) tl.varilla(v3(...camino[i]), v3(...camino[i + 1]), 0.07, m, g); };

const MONTAJES = {
  daniell(tl, g) {
    const cable = tl.mat({ color: '#5B667A', roughness: 0.6 });
    const vasos = [-2.6, 2.6].map((x) => vaso(tl, x, -3.0, 1.55, 2.8, g));
    vasos[0].liquido(0.8, '#C9D8E8', 0.35); vasos[1].liquido(0.8, '#2E7BE0', 0.4);
    const zinc = tl.caja(0.7, 3.3, 0.2, tl.mat({ color: '#9AA3B0', metalness: 0.7, roughness: 0.4 }), -2.9, -1.1, 0, g);
    const cobre = tl.caja(0.55, 3.3, 0.2, tl.mat({ color: '#C87A4A', metalness: 0.7, roughness: 0.3 }), 2.9, -1.1, 0, g);
    const capa = tl.caja(0.62, 1.9, 0.27, tl.mat({ color: '#A8502A', roughness: 0.85 }), 2.9, -1.75, 0, g);
    // puente salino: un tubo en U invertida
    const puente = tl.mat({ color: '#E9E4D8', transparent: true, opacity: 0.75, roughness: 0.3, depthWrite: false });
    const u = [[-1.6, -2.0, 0.2], [-1.6, 0.35, 0.2], [1.6, 0.35, 0.2], [1.6, -2.0, 0.2]];
    for (let i = 0; i < 3; i++) { const t = tl.varilla(v3(...u[i]), v3(...u[i + 1]), 0.26, puente, g); t.renderOrder = 4; }
    const ruta = [[-2.9, 0.55, 0], [-2.9, 2.2, 0], [0, 2.2, 0], [2.9, 2.2, 0], [2.9, 0.55, 0]];
    cables(tl, g, ruta, cable);
    tl.caja(1.7, 0.95, 0.3, tl.mat({ color: '#F4F2EC', roughness: 0.6 }), 0, 2.2, 0.05, g);
    const ev = rotulo(tl, '0,00 V', 0, 2.2, { padre: g, z: 0.5, prio: 3, extra: COLOR_FUERTE });
    const e = tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 });
    const electrones = viajeros(tl, g, ruta.map(([x, y]) => [x, y, 0.4]), 12, e);
    // iones: el zinc pasa a la solución; el cobre se deposita
    const zn = Array.from({ length: 4 }, () => { const a = atomo('Zn', 0.24); g.add(a); return a; });
    const cu = Array.from({ length: 4 }, () => { const a = atomo('Cu', 0.24); g.add(a); return a; });
    const sal = tl.mat({ color: '#8E6BB8', roughness: 0.4 }), sal2 = tl.mat({ color: '#2E9E7A', roughness: 0.4 });
    const anion = viajeros(tl, g, [...u].reverse().map(([x, y]) => [x, y, 0.45]), 5, sal, 0.13);
    const cation = viajeros(tl, g, u.map(([x, y]) => [x, y, 0.45]), 5, sal2, 0.13);
    rotulo(tl, 'zinc (−)', -4.85, 0.55, { padre: g, prio: 3 });
    rotulo(tl, 'cobre (+)', 4.9, 0.55, { padre: g, prio: 3 });
    const eIzq = rotulo(tl, 'el zinc pasa a\nla solución (Zn²⁺)', -5.3, -1.6, { padre: g, prio: 2 });
    const eDer = rotulo(tl, 'el Cu²⁺ se pega\nal cobre', 5.2, -1.6, { padre: g, prio: 2 });
    rotulo(tl, 'puente salino', 0, 1.05, { padre: g, prio: 1 });
    rotulo(tl, 'solución con zinc', -2.6, -3.55, { padre: g, prio: 2 });
    rotulo(tl, 'solución con cobre', 2.6, -3.55, { padre: g, prio: 2 });
    return {
      caja: cajaDe(-6.9, -3.95, 6.7, 2.85),
      pintar(t, paso, k, nuevo, pila) {
        const conectada = !nuevo && (paso > 0 || k > 0.5);
        const corre = !nuevo && (paso > 0 || k > 0.6);
        const avance = nuevo || paso < 2 ? 0 : k;
        escribir(tl, ev, `${dec(conectada ? pila.voltaje : 0, 2)} V`);
        electrones(t * 0.22, corre);
        anion(t * 0.16, corre); cation(t * 0.16, corre);
        zinc.scale.x = 1 - 0.4 * avance;
        capa.visible = avance > 0.02; capa.scale.set(0.9 + 0.5 * avance, Math.max(0.01, avance), 1);
        zn.forEach((a, i) => {
          const f = (t * 0.22 + i / 4) % 1;
          a.visible = corre; a.position.set(-2.5 + 0.95 * f - (i % 2) * 1.4 * f, -2.3 + i * 0.45, 0.35);
        });
        cu.forEach((a, i) => {
          const f = (t * 0.22 + i / 4) % 1;
          a.visible = corre; a.position.set(1.7 + 0.9 * f + (i % 2) * 1.9 * (1 - f), -2.3 + i * 0.45, 0.35);
        });
        eIzq.visible = corre; eDer.visible = corre;
      },
    };
  },
  limon: (tl, g) => limones(tl, g, 1),
  limones: (tl, g) => limones(tl, g, 4),
};

function limones(tl, g, n) {
  const cable = tl.mat({ color: '#5B667A', roughness: 0.6 });
  const cascara = tl.mat({ color: '#F2D53C', roughness: 0.65 });
  const zinc = tl.mat({ color: '#9AA3B0', metalness: 0.7, roughness: 0.4 }), cobre = tl.mat({ color: '#C87A4A', metalness: 0.7, roughness: 0.3 });
  const paso = 3.1, x0 = -(n - 1) * paso / 2;
  const ruta = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * paso;
    const limon = tl.bola(1, cascara, x, -1.7, 0, g); limon.scale.set(1.3, 0.95, 0.85);
    tl.caja(0.18, 1.3, 0.16, zinc, x - 0.6, -0.75, 0.55, g);
    tl.cil(0.33, 0.1, cobre, x + 0.6, -0.55, 0.55, g).rotation.x = Math.PI / 2;
    tl.caja(0.16, 0.6, 0.1, cobre, x + 0.6, -0.95, 0.55, g);
    if (i) { const c = [[x - paso + 0.6, -0.25, 0.55], [x - paso + 1.2, 0.45, 0.55], [x - 0.6, 0.45, 0.55], [x - 0.6, -0.1, 0.55]]; cables(tl, g, c, cable); ruta.push(...c); }
  }
  const primero = x0, ultimo = x0 + (n - 1) * paso;
  const sale = [[0, 1.9, 0.55], [primero - 1.7, 1.9, 0.55], [primero - 1.7, -0.1, 0.55], [primero - 0.6, -0.1, 0.55]];
  const vuelve = [[ultimo + 0.6, -0.25, 0.55], [ultimo + 1.7, -0.25, 0.55], [ultimo + 1.7, 1.9, 0.55], [0, 1.9, 0.55]];
  // el primer zinc entrega electrones: van por arriba, encienden el LED y llegan al último cobre
  const camino = [sale[3], sale[2], sale[1], sale[0], vuelve[2], vuelve[1], vuelve[0]];
  cables(tl, g, sale, cable); cables(tl, g, vuelve, cable);
  const led = tl.mat({ color: '#7A2A2A', emissive: new THREE.Color('#000000'), roughness: 0.3 });
  tl.cil(0.34, 0.5, led, 0, 2.15, 0.55, g); tl.bola(0.34, led, 0, 2.4, 0.55, g);
  const brillo = tl.bola(0.7, tl.basico({ color: '#FF5A4A', transparent: true, opacity: 0.28, depthWrite: false }), 0, 2.4, 0.55, g);
  const e = tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 });
  const electrones = viajeros(tl, g, camino.map(([x, y, z]) => [x, y, z + 0.15]), n > 1 ? 14 : 9, e);
  // en serie, el cable entre limones también lleva electrones
  const entre = [];
  for (let i = 1; i < n; i++) { const x = x0 + i * paso; entre.push(viajeros(tl, g, [[x - 0.6, -0.1, 0.7], [x - 0.6, 0.45, 0.7], [x - paso + 1.2, 0.45, 0.7], [x - paso + 0.6, -0.25, 0.7]], 3, e, 0.1)); }
  const ev = rotulo(tl, '0,00 V', 1.9, 2.55, { padre: g, prio: 3, extra: COLOR_FUERTE });
  const eLed = rotulo(tl, 'LED apagado', -2.4, 2.55, { padre: g, prio: 3 });
  rotulo(tl, 'zinc (−)', primero - 0.6, -3.15, { padre: g, prio: 2 });
  rotulo(tl, 'cobre (+)', ultimo + 0.95, -3.15, { padre: g, prio: 2 });
  return {
    caja: n > 1 ? cajaDe(-7.0, -3.6, 7.0, 3.1) : cajaDe(-4.4, -3.6, 4.4, 3.1),
    pintar(t, p, k, nuevo, pila) {
      const conectada = !nuevo && (p > 0 || k > 0.5);
      const corre = !nuevo && (p > 0 || k > 0.6);
      const luz = corre && enciende(pila.voltaje);
      escribir(tl, ev, `${dec(conectada ? pila.voltaje : 0, 2)} V`);
      electrones(t * 0.14, corre); entre.forEach((f) => f(t * 0.3, corre));
      led.color.set(luz ? '#FF4A3A' : '#7A2A2A'); led.emissive.set(luz ? '#E0301F' : '#000000');
      brillo.visible = luz; brillo.scale.setScalar(0.7 + 0.08 * Math.sin(t * 6));
      eLed.userData.extra = luz ? COLOR_ROJO : {};
      eLed.userData.texto = null;
      escribir(tl, eLed, luz ? 'LED encendido' : corre ? `no alcanza: pide ${dec(V_LED)} V` : 'LED apagado');
    },
  };
}

export function escenaPila(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-6.9, -3.95, 6.7, 2.85), [0, 0.08, 1], 30);
  const fin = cierre(app, 'generacion/pila', [
    { id: 'energia', q: '¿De dónde sale la energía eléctrica de una pila?', op: ['De una reacción química entre los metales y la solución', 'De electricidad que estaba guardada en el cable', 'Del calor del ambiente'], ok: 0,
      si: 'El zinc entrega electrones; en el cobre los reciben los iones Cu²⁺ de la solución. Es energía química que pasa a eléctrica.', no: 'Mire qué le pasa a cada metal mientras corren los electrones.' },
    { id: 'serie', q: '¿Por qué 4 limones encienden el LED y 1 no?', op: ['Porque en serie se suman sus voltajes', 'Porque 4 limones tienen más jugo en total', 'Porque el LED se calienta'], ok: 0,
      si: '4 × 0,9 V = 3,6 V, más que los 1,8 V que pide el LED.', no: 'Compare los voltajes de 1 limón y de 4.' },
  ], { unaVez: true });
  const rep = reproductor({ pasos: PASOS, accion: { texto: 'Conectar la pila', icono: IC.play } });
  let actual = PILAS[0], sub = null, tls = null, obj = null, graf = null, ultimo = 0, listo = false, previo = '';
  const car = carrusel(app, { etiqueta: 'Pila', valor: actual.id, unidad: 'pilas', alCambiar: (id) => poner(id), items: PILAS.map((p) => ({ id: p.id, t: p.corto, sub: `${dec(p.voltaje)} V`, mini: miniAtomos(['Zn', 'Cu']) })) });
  const estadoTxt = h('p', { class: 'nota-estado', role: 'status' });
  const nota = h('p', { class: 'ptxt suave' });
  const bSerie = bloqueCalculo(null); // voltaje de los limones en serie, con la notación de Ajustes
  app.panel.append(
    texto('Una <b>pila</b> transforma energía química en eléctrica: en un metal salen electrones y en el otro llegan y reaccionan con iones de la solución.'),
    h('div', { 'data-dock': '' }, car), h('div', { 'data-dock': '' }, rep), estadoTxt, nota, bSerie,
    h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('thead', {}, h('tr', {}, h('th', {}, 'Pila de uso diario'), h('th', {}, 'Voltaje'))),
      h('tbody', {}, h('tr', {}, h('td', {}, 'Alcalina (AA, AAA)'), h('td', {}, '1,5 V')), h('tr', {}, h('td', {}, 'Batería de litio (celular)'), h('td', {}, 'cerca de 3,7 V')))),
    texto('Una <b>batería</b> recargable es una pila cuya reacción se puede devolver conectándola a la corriente.', 'suave'));

  const FRASES = {
    daniell: ['Al unir los dos metales con un cable y poner el puente salino, el circuito queda cerrado.', 'El zinc entrega electrones: viajan por el cable hasta el cobre. Los iones del puente cierran el circuito.', 'El zinc se adelgaza y sobre el cobre se pega cobre nuevo: los reactivos se van gastando.'],
    limon: ['Se clavan un clavo galvanizado (zinc) y una moneda de cobre en el limón, y se cierra el circuito.', 'El jugo ácido deja pasar iones; los electrones van del zinc al cobre por el cable.', 'Con un solo limón hay cerca de 0,9 V: no alcanza para el LED.'],
    limones: ['Cada cobre se une al zinc del limón siguiente: eso es conectar en serie.', 'Los voltajes se suman: 4 × 0,9 V = 3,6 V.', 'Ya alcanza y el LED enciende, aunque poco: un limón entrega muy poca corriente.'],
  };

  function armarGrafico() {
    if (graf) { graf.quitar(); graf = null; }
    if (actual.id === 'daniell') graf = graficoVivo(app, { titulo: 'Cambio de masa (ejemplo)', ejeX: 'avance de la reacción (%)', ejeY: 'g', x: [0, 100], y: [0, 0.8], series: [{ nombre: 'Zn perdido', color: '#5B667A' }, { nombre: 'Cu ganado', color: '#C8643A' }], unidad: 'g', decimales: 2, puedeExplorar: () => !rep.estado().andando });
    ultimo = 0;
  }
  function poner(id) {
    actual = PILAS.find((p) => p.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    obj = MONTAJES[id](tls, tls.raiz);
    rep.reiniciar(); listo = false; previo = '';
    armarGrafico();
    nota.textContent = id === 'daniell' ? `Gráfico de ejemplo: cuando reaccionan ${dec(MOL_EJEMPLO, 2)} mol, el zinc pierde masa y el cobre la gana. Voltaje en condiciones estándar.` : 'El voltaje del limón es un valor típico: cambia con el limón y con los metales.';
    car.poner(id);
    if (actual.celdas > 1) ponerCalculo(bSerie, producto(D(actual.celdas), D(V_LIMON, 'V')), { d: 1, titulo: 'Voltaje total: en serie se suman' });
    else ponerCalculo(bSerie, null);
    fin.decir(`<b>${actual.n}.</b> Apriete <b>Conectar la pila</b>: ¿hacia dónde van los electrones?`);
    requestAnimationFrame(() => { if (grupo.parent) app.encuadrarLibre(obj.caja, v3(0, 0.08, 1)); });
    if (app.despertar) app.despertar(600);
  }
  poner(actual.id);
  app.extra.vida = {
    pila: () => actual.id, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso),
    voltaje: () => actual.voltaje, enciende: () => enciende(actual.voltaje),
  };
  let reloj = 0;
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = e.nuevo ? 0 : e.paso, k = e.fin ? 1 : e.nuevo ? 0 : e.k;
      // el movimiento sigue mientras está conectada, aunque el reproductor haya terminado
      obj.pintar(e.fin ? e.t + reloj : e.t, paso, k, e.nuevo, actual);
      if (graf) {
        const a = paso < 2 || e.nuevo ? 0 : k * 100;
        if (a < ultimo - 0.01) graf.limpiar();
        if (a - ultimo > 8 || a < ultimo - 0.01) { graf.limpiar(); for (let s = 0; s < a; s += 4) { const m = masas(s / 100); graf.poner(s, [m.zn, m.cu]); } }
        const m = masas(a / 100); graf.poner(a, [m.zn, m.cu]);
        ultimo = a;
      }
      const t = e.nuevo ? `${PASOS.length} pasos.` : `${paso + 1} de ${PASOS.length} · ${FRASES[actual.id][paso]}`;
      if (t !== previo) { previo = t; ponerTexto(estadoTxt, t); estadoTxt.hidden = false; }
      if (e.fin && !listo) { listo = true; if (actual.id === 'daniell') fin.preguntar('energia'); if (actual.id === 'limones') fin.preguntar('serie'); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    caja: () => obj.caja,
    salir() { if (graf) graf.quitar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
