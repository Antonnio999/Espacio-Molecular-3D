// OA 15 · Elementos traza: se necesitan muy poco, pero se necesitan. Cuerpo, órgano donde actúa cada uno y
// una curva (esquemática) de cuánta salud hay según la cantidad que se consume.
import * as THREE from 'three';
import { h, carrusel, segmentado, ponerTexto } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, atomo, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { TRAZA, zona, salud } from './atomos_datos.js';
import { crearPaisaje } from '../../paisaje.js';
import { pareja, PERSONAS, MARCAS } from '../../personas.js';
import { copias } from './enjambre.js';

const ZONA = { poco: 'Falta', justo: 'Lo justo', mucho: 'De más' };
// la figura: 5,6 de alto, de pie en y = -2,75. S: cuánto crece respecto de una persona de 1,8
const FX = -3.7, PIES = -2.75, ALTO_FIGURA = 5.6, S = ALTO_FIGURA / 1.8;
// dónde actúa cada elemento, sobre la figura: la sangre (en el pecho), la tiroides (en el cuello), los dientes y la piel del brazo.
// Son las marcas que comparten el hombre y la mujer: al cambiar de figura, el aro y su línea siguen en el mismo lugar
const alto = (y) => PIES + y * S, SITIO = { Fe: [FX + 0.22, alto(MARCAS.pecho)], I: [FX, alto(MARCAS.cuello)], F: [FX, alto(MARCAS.boca)], Zn: [FX + MARCAS.antebrazo[0] * S, alto(MARCAS.antebrazo[1])] };
const FRENTE = 0.56; // el aro va casi pegado a la figura: así marca el mismo lugar desde cualquier ángulo
const VX = 1.9, VR = 2.55; // ventana de aumento

function figura(tl, K) { // el hombre y la mujer sobre la misma base; se ve uno de los dos
  const g = new THREE.Group(); g.position.set(FX, PIES, 0); tl.raiz.add(g);
  const dos = pareja(K, { alto: ALTO_FIGURA }); g.add(dos.g);
  K.malla(new THREE.LatheGeometry([[0, 0], [1.02, 0], [1.08, -0.03], [1.1, -0.08], [1.1, -0.2], [1.06, -0.24]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 48), { padre: g, material: K.guardar(new THREE.MeshStandardMaterial({ color: '#C3C8D1', roughness: 0.9 })) }).raycast = () => {};
  return dos;
}
// glóbulo rojo: un disco hundido al medio, más oscuro donde es más delgado
function globulo() {
  const P = [[0, 0.045], [0.07, 0.05], [0.14, 0.082], [0.21, 0.1], [0.27, 0.085], [0.305, 0.045], [0.312, 0]], perfil = [...P.map(([x, y]) => [x, -y]), ...P.slice(0, -1).reverse()];
  const g = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const k = 0.7 + 0.3 * Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / 0.18); col.push(k, k, k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

/* lo que se ve en la ventana: dibujar(tl, g) → poner(cantidad 0–100, reloj) */
const VENTANAS = {
  Fe(tl, g) {
    const tubo = tl.mat({ color: '#F6C9C9', transparent: true, opacity: 0.45, depthWrite: false });
    const t = tl.cil(1.25, 4.2, tubo, 0, 0, -0.5, g, { abierto: true }); t.rotation.z = Math.PI / 2;
    const rojo = tl.mat({ color: '#C8323C', roughness: 0.45, vertexColors: true }), sangre = copias(tl.guardar, globulo(), rojo, 22, g);
    const celulas = Array.from({ length: 22 }, (_, i) => { const c = new THREE.Object3D(); c.rotation.set(azar(i, 2) - 0.5, azar(i, 3) - 0.5, azar(i, 4) * 3); return c; });
    return (v, reloj) => {
      const n = v < 30 ? Math.round(6 + 14 * (v / 30)) : v > 70 ? 22 : 20;
      rojo.color.set(v < 30 ? '#E79AA0' : v > 70 ? '#8E1F2A' : '#C8323C');
      celulas.forEach((c, i) => {
        c.visible = i < n;
        const x = ((azar(i, 6) * 4 + reloj * 0.5) % 4) - 2;
        c.position.set(x, (azar(i, 7) - 0.5) * 1.8, (azar(i, 9) - 0.5) * 0.6);
      });
      sangre.seguir(celulas);
    };
  },
  I(tl, g) {
    const trq = tl.mat({ color: '#E8D7C8' }), glan = tl.mat({ color: '#C4623F', roughness: 0.55 });
    tl.cil(0.42, 3.4, trq, 0, 0, -0.3, g);
    for (let i = 0; i < 6; i++) { const a = tl.toro(0.44, 0.06, tl.mat({ color: '#C9B09C' }), 0, -1.3 + i * 0.5, -0.3, g); a.rotation.x = Math.PI / 2; }
    const lob = [-1, 1].map((s) => { const b = tl.bola(1, glan, s * 0.62, 0, 0.15, g); return b; });
    const istmo = tl.bola(1, glan, 0, -0.3, 0.25, g);
    return (v) => {
      const k = v < 30 ? 1 + 1.0 * (1 - v / 30) : v > 70 ? 1 + 0.3 * ((v - 70) / 30) : 1;
      lob.forEach((b, i) => { b.scale.set(0.42 * k, 0.8 * k, 0.34 * k); b.position.x = (i ? 1 : -1) * (0.55 + 0.22 * (k - 1)); b.rotation.z = (i ? -1 : 1) * 0.25; });
      istmo.scale.set(0.42 * k, 0.18 * k, 0.2 * k);
    };
  },
  F(tl, g) {
    const esm = tl.mat({ color: '#F7F4EA', roughness: 0.25 }), raiz = tl.mat({ color: '#E3D3B0' });
    const corona = tl.bola(1, esm, 0, 0.45, 0, g); corona.scale.set(1.15, 0.95, 0.75);
    [-0.5, 0.5].forEach((x) => tl.cil(0.3, 1.6, raiz, x, -0.85, 0, g, { rb: 0.08 }));
    tl.caja(4, 0.9, 0.8, tl.mat({ color: '#E28A8A' }), 0, -0.75, -0.6, g);
    const hoyo = tl.bola(1, tl.mat({ color: '#4A2B17' }), 0.3, 0.9, 0.55, g);
    const manchas = Array.from({ length: 7 }, (_, i) => tl.bola(1, tl.mat({ color: '#B58B52' }), -0.7 + azar(i, 2) * 1.4, 0.05 + azar(i, 3) * 0.9, 0.7, g));
    return (v) => {
      const c = v < 30 ? 1 - v / 30 : 0;
      hoyo.visible = c > 0.05; hoyo.scale.set(0.45 * c, 0.38 * c, 0.25 * c);
      const f = v > 70 ? (v - 70) / 30 : 0;
      manchas.forEach((m, i) => { m.visible = f > i / 8; m.scale.set(0.16, 0.09, 0.05); });
    };
  },
  Zn(tl, g) {
    tl.caja(4.2, 2.6, 0.4, tl.mat({ color: '#E9B997', roughness: 0.8 }), 0, 0, -0.5, g);
    const herida = tl.mat({ color: '#B3242F' }), costra = tl.mat({ color: '#7A4A34' });
    const corte = tl.bola(1, herida, 0, 0, -0.25, g);
    const puntos = Array.from({ length: 6 }, (_, i) => tl.bola(0.09, costra, -1.25 + i * 0.5, 0, -0.2, g));
    return (v) => {
      // con poco zinc la herida sigue abierta; con lo justo está cerrando
      const abierta = v < 30 ? 1 - 0.5 * (v / 30) : v > 70 ? 0.3 : 0.14;
      corte.scale.set(1.55, 0.6 * abierta, 0.12);
      puntos.forEach((p) => { p.visible = abierta < 0.2; });
    };
  },
};

export function escenaTraza(app, grupo) {
  const caja = cajaDe(-5.2, -3.75, 4.9, 3.7), K = crearPaisaje(app);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 30);
  const fin = cierre(app, 'vida/traza', [
    { id: 'que', q: '¿Qué significa que el hierro sea un elemento traza?', op: ['El cuerpo lo necesita en muy poca cantidad, pero es indispensable', 'No sirve: está por contaminación', 'Es el elemento más abundante del cuerpo'], ok: 0,
      si: 'Son solo unos gramos y sin ellos la sangre no transporta bien el oxígeno.', no: 'Mire cuánto hay en el cuerpo y qué pasa cuando falta.' },
    { id: 'sal', q: '¿Por qué en Chile la sal lleva yodo?', op: ['Para que la tiroides tenga suficiente y no aparezca bocio', 'Para que la sal no se humedezca', 'Para darle color'], ok: 0,
      si: 'Se agrega a un alimento que casi todos consumen, en pequeñas cantidades.', no: 'Elija yodo y deje la cantidad baja.' },
  ], { unaVez: true });

  const quien = figura(tl, K);
  const mAnillo = tl.mat({ color: '#F59E0B', emissive: new THREE.Color('#7A4A00') });
  const anillo = tl.toro(0.24, 0.05, mAnillo, 0, 0, FRENTE);
  const linea = tl.malla(tl.guardar(new THREE.CylinderGeometry(1, 1, 1, 8)), mAnillo);
  const marco = tl.toro(VR, 0.07, tl.mat({ color: '#8C9BB8' }), VX, -0.1, 0);
  const titulo = rotulo(tl, ' ', VX, 3.25, { prio: 3, extra: COLOR_FUERTE });
  const eZona = rotulo(tl, ' ', VX, -3.35, { prio: 3 });
  rotulo(tl, 'Cuerpo humano', FX, -3.35, { prio: 2 });

  const graf = graficoVivo(app, { titulo: 'Cantidad y salud (esquema)', ejeX: 'cantidad que se consume', ejeY: 'salud', x: [0, 100], y: [0, 110], series: [{ nombre: 'salud', color: '#1E6BFF' }], unidad: '', decimales: 0, puedeExplorar: () => false });
  for (let v = 0; v <= 100; v += 2) graf.poner(v, [salud(v)]);

  let actual = TRAZA[0], cantidad = 50, sub = null, tls = null, dibujo = null, reloj = 0, espera = 0, vioFalta = false, pidio = false;
  const car = carrusel(app, { etiqueta: 'Elemento', valor: actual.id, unidad: 'elementos', alCambiar: (id) => poner(id), items: TRAZA.map((x) => ({ id: x.id, t: x.n, sub: x.id, mini: miniAtomos([x.id]) })) });
  const des = deslizador({ etiqueta: 'Cantidad', min: 0, max: 100, paso: 1, valor: cantidad, texto: (v) => ZONA[zona(v)], alCambiar: (v) => { cantidad = v; pintar(); } });
  const datos = h('p', { class: 'ptxt' });
  const efecto = h('p', { class: 'nota-estado', role: 'status' });
  app.panel.append(
    texto('Del cuerpo, <b>96 %</b> es O, C, H y N. Otros elementos están en cantidades muy pequeñas: se llaman <b>traza</b>.'),
    h('div', { 'data-dock': '' }, car), des, h('div', { 'data-dock': '' }, segmentado(PERSONAS, quien.quien(), (v) => { quien.poner(v); app.despertar(400); })), efecto, datos,
    h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('tbody', {},
      h('tr', {}, h('td', {}, h('b', {}, 'Primarios')), h('td', {}, 'O, C, H, N (y P, S)')),
      h('tr', {}, h('td', {}, h('b', {}, 'Secundarios')), h('td', {}, 'Ca, K, Na, Cl, Mg')),
      h('tr', {}, h('td', {}, h('b', {}, 'Traza')), h('td', {}, 'Fe, Zn, I, F, Cu, Se…')))),
    texto('En Chile se agrega yodo a la sal, flúor al agua potable y hierro a la harina de trigo.', 'suave'));

  function pintar() {
    const z = zona(cantidad);
    graf.poner(cantidad, [salud(cantidad)]);
    escribir(tl, eZona, `${ZONA[z]} de ${actual.n.toLowerCase()}`);
    eZona.userData.extra = z === 'justo' ? {} : COLOR_ROJO; eZona.userData.texto = null;
    escribir(tl, eZona, `${ZONA[z]} de ${actual.n.toLowerCase()}`);
    ponerTexto(efecto, actual[z]);
    efecto.dataset.tipo = z === 'justo' ? 'ok' : 'alerta';
    efecto.hidden = false;
    if (z === 'poco' && actual.id === 'I') vioFalta = true;
    if (app.despertar) app.despertar(800);
  }
  function poner(id) {
    actual = TRAZA.find((x) => x.id === id);
    espera = 0; pidio = false; // cada vez que se elige un elemento, su pregunta puede salir una vez
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); sub.position.set(VX, -0.1, 0); tl.raiz.add(sub); tls = taller(sub);
    dibujo = VENTANAS[id](tls, tls.raiz);
    const at = atomo(id, 0.42); at.position.set(-2.35, 2.2, 0.4); sub.add(at);
    const [x, y] = SITIO[id];
    anillo.position.set(x, y, FRENTE);
    const a = v3(x + 0.26, y, FRENTE), b = v3(VX - VR, -0.1, 0), d = b.clone().sub(a);
    linea.position.copy(a).addScaledVector(d, 0.5); linea.scale.set(0.025, d.length(), 0.025);
    linea.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
    escribir(tl, titulo, `${actual.n}: ${actual.cuanto.split(',')[0]} en el cuerpo`);
    datos.innerHTML = `<b>${actual.n} (${actual.id}).</b> ${actual.sirve} En el cuerpo hay ${actual.cuanto}. <br><b>Dónde se obtiene:</b> ${actual.donde}`;
    cantidad = 50; des.poner(50);
    car.poner(id);
    pintar();
    fin.decir(`<b>${actual.n}.</b> Mueva <b>Cantidad</b>: ¿qué pasa si falta? ¿y si sobra?`);
  }
  poner(actual.id);
  app.ganchos.fijar = (id, v = 50) => { poner(id); cantidad = v; des.poner(v); pintar(); };
  app.extra.vida = { elemento: () => actual.id, cantidad: () => cantidad, zona: () => zona(cantidad) };

  return {
    actualizar(dt, t) {
      reloj += dt;
      anillo.scale.setScalar(1 + 0.12 * Math.sin((t || reloj) * 4));
      if (dibujo) dibujo(cantidad, reloj);
      // la primera pregunta, al haber movido el hierro; la del yodo, al ver qué pasa cuando falta
      const id = actual.id === 'Fe' && zona(cantidad) !== 'justo' ? 'que' : actual.id === 'I' && vioFalta ? 'sal' : null;
      espera = id && !pidio ? espera + dt : 0;
      if (espera > 1.2) { pidio = true; fin.preguntar(id); }
    },
    caja: () => caja,
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } graf.quitar(); tl.salir(); K.dispose(); fin.quitar(); },
  };
}
