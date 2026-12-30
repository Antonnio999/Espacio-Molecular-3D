// OA 8 · El electroscopio: acercar sin tocar, cargar por contacto y cargar por inducción (con el dedo a tierra).
// Cada electrón dibujado (−) se ve moverse; los protones (+) no se mueven. Todo sale del tiempo del reproductor.
import * as THREE from 'three';
import { h, segmentado, reproductor, boton, ponerTexto, IC } from '../../ui.js';
import { spriteTexto, alFrente } from '../../graficos.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { vidrio } from './util.js';
import { BASE, VARILLAS, METODOS, estado, frase, txCarga } from './cargas_calc.js';

const CY = 2.6, RE = 0.95;          // centro y radio de la esfera de arriba
const BY = -0.3, LARGO = 2.3;       // bisagra y largo de las hojas
const DIR = v3(Math.cos(0.32), Math.sin(0.32), 0); // por dónde llega la varilla

const mas = () => spriteTexto('+', 0.34, { color: '#C8323C', tam: 80, peso: 900, contorno: '#FFFFFF' });

export function escenaElectroscopio(app, grupo) {
  const caja = cajaDe(-4.6, -3.75, 6.4, 5.0);
  const tl = montar(app, grupo, caja, [0, 0.06, 1], 30);
  const fin = cierre(app, 'cargas/electroscopio', [
    { id: 'acercar', q: 'Al acercar la varilla sin tocar y luego alejarla, las hojas se cierran. ¿Por qué?', op: ['La carga total no cambió: los electrones solo se corrieron', 'La carga se quedó en el aire', 'El vidrio del frasco la borró'], ok: 0,
      si: 'Los electrones se mueven dentro del metal y vuelven. No entró ni salió ninguno.', no: 'Mire la tabla: ¿cambió la carga del electroscopio completo?' },
    { id: 'contacto', q: 'Al cargar por contacto, ¿con qué carga queda el electroscopio?', op: ['Del mismo signo que la varilla', 'De signo contrario', 'Neutro'], ok: 0,
      si: 'Al tocar, los electrones pasan de un cuerpo al otro y ambos se reparten la carga.', no: 'Mire la tabla después de retirar la varilla.' },
    { id: 'induccion', q: 'Al cargar por inducción, ¿con qué carga queda?', op: ['De signo contrario a la varilla', 'Del mismo signo que la varilla', 'Neutro'], ok: 0,
      si: 'El dedo dejó salir (o entrar) electrones mientras la varilla estaba cerca.', no: 'Mire la tabla: compare el signo final con el de la varilla.' },
  ], { unaVez: true });

  /* ---------- frasco, tapón, barra, esfera y hojas ---------- */
  const metal = tl.mat({ color: '#AEB7C4', metalness: 0.7, roughness: 0.3 });
  const oro = tl.mat({ color: '#E8B94A', metalness: 0.45, roughness: 0.35 });
  const pared = tl.cil(2.2, 3.9, tl.guardar(vidrio()), 0, -1.0, 0, tl.raiz, { abierto: true }); pared.renderOrder = 6;
  pared.raycast = () => {};
  const aro = tl.mat({ color: '#9FB6CF', metalness: 0.3, roughness: 0.2 });
  [0.95, -2.95].forEach((y) => { const t = tl.toro(2.2, 0.05, aro, 0, y, 0); t.rotation.x = Math.PI / 2; });
  tl.cil(2.25, 0.2, tl.mat({ color: '#8A6A4A', roughness: 0.85 }), 0, -3.05, 0);
  tl.cil(0.6, 0.42, tl.mat({ color: '#C9A06A', roughness: 0.9 }), 0, 1.08, 0);
  tl.varilla(v3(0, BY, 0), v3(0, CY - RE + 0.05, 0), 0.13, metal);
  tl.bola(RE, tl.mat({ color: '#C3CBD8', metalness: 0.35, roughness: 0.45 }), 0, CY, 0);
  const hojas = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0, BY, 0); tl.raiz.add(g);
    tl.caja(0.84, LARGO, 0.08, oro, s * 0.02, -LARGO / 2, 0, g);
    return g;
  });

  /* ---------- cargas: protones fijos y electrones que se mueven ---------- */
  const matE = tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.45 });
  const electron = (padre) => {
    const m = tl.bola(0.13, matE, 0, 0, 0, padre);
    const s = spriteTexto('−', 0.28, { color: '#FFFFFF', tam: 80, peso: 900, contorno: 'rgba(20,40,90,0.8)' });
    s.scale.multiplyScalar(1 / 0.13); m.add(s); alFrente(s); // el signo va siempre sobre la cara que se está viendo
    return m;
  };
  // entero por fuera de la esfera, también en la orilla: se aleja en la dirección en que mira la superficie
  const enEsfera = (x, y) => v3(x, y, Math.sqrt(Math.max(0.05, RE * RE - x * x - y * y))).setLength(RE + 0.15).add(v3(0, CY, 0));
  const pares = [0.5, 0.17, -0.17, -0.5].flatMap((y) => [[-0.5, y], [0.12, y]]); // 8 protones con su electrón al lado
  const sueltos = [[-0.72, 0.17], [0.7, 0.17], [-0.72, -0.17], [0.7, -0.17], [-0.22, 0.74], [0.22, 0.74], [-0.22, -0.74], [0.22, -0.74]];
  pares.forEach(([x, y]) => { const s = mas(); s.position.copy(enEsfera(x, y)); tl.raiz.add(s); });
  const lugaresEsfera = [...pares.map(([x, y]) => enEsfera(x + 0.24, y)), ...sueltos.map(([x, y]) => enEsfera(x, y))];
  // en cada hoja: 4 pares a lo largo y hasta 4 electrones más
  const enHoja = (i, col) => v3(col, -0.55 - i * 0.46, 0.2);
  hojas.forEach((g) => { for (let i = 0; i < 4; i++) { const s = mas(); s.position.copy(enHoja(i, -0.24)); g.add(s); } });
  const lugarHoja = (lado, n) => (n < 4 ? enHoja(n, 0.02) : enHoja(n - 4, 0.28)).clone();
  const elec = Array.from({ length: BASE * 4 }, () => electron(tl.raiz));

  /* ---------- varilla y dedo ---------- */
  const varillas = {
    plastico: tl.mat({ color: '#3E4C63', roughness: 0.35 }),
    vidrio: tl.mat({ color: '#9FD4EE', roughness: 0.08, transparent: true, opacity: 0.75 }),
  };
  const varilla = new THREE.Group(); tl.raiz.add(varilla);
  const palo = tl.cil(0.3, 3.2, varillas.plastico, 0, 0, 0, varilla);
  palo.quaternion.setFromUnitVectors(v3(0, 1, 0), DIR); palo.position.copy(DIR).multiplyScalar(1.6);
  const punta = tl.bola(0.3, varillas.plastico, 0, 0, 0, varilla);
  // las cargas de la varilla (un dibujo cada dos electrones)
  const cargasVarilla = Array.from({ length: 8 }, (_, i) => {
    const p = DIR.clone().multiplyScalar(0.25 + i * 0.38).add(v3(0, 0, 0.45)); // por fuera de la varilla, que mide 0,3 de radio
    const neg = electron(varilla); neg.position.copy(p);
    const pos = mas(); pos.position.copy(p); varilla.add(pos);
    return { neg, pos };
  });
  const dedo = new THREE.Group(); tl.raiz.add(dedo);
  const piel = tl.mat({ color: '#E9B997', roughness: 0.75 });
  tl.varilla(v3(-RE - 0.12, CY, 0), v3(-3.3, CY - 0.55, 0), 0.24, piel, dedo);
  tl.bola(0.24, piel, -RE - 0.14, CY, 0, dedo);
  const cable = tl.mat({ color: '#2F6B3A', roughness: 0.5 });
  tl.varilla(v3(-3.3, CY - 0.55, 0), v3(-3.3, -1.5, 0), 0.06, cable, dedo);
  [[1.1, -1.5], [0.72, -1.72], [0.36, -1.94]].forEach(([w, y]) => tl.caja(w, 0.09, 0.12, cable, -3.3, y, 0, dedo));
  rotulo(tl, 'dedo:\na tierra', -3.45, -2.75, { padre: dedo, prio: 2 });

  const eVarilla = rotulo(tl, ' ', 3.6, 1.6, { prio: 2 });
  const eEsfera = rotulo(tl, ' ', 0, 4.35, { prio: 3 });
  const eHojas = rotulo(tl, ' ', 0, -3.5, { prio: 3, extra: COLOR_FUERTE });

  /* ---------- controles y tabla ---------- */
  let metodo = 'acercar', material = 'plastico', preguntado = false, reloj = 0, actual = null;
  const rep = reproductor({ pasos: METODOS[metodo].pasos, accion: { texto: 'Hacer el experimento', icono: IC.play } });
  const celdas = ['Esfera (arriba)', 'Hojas (abajo)', 'Electroscopio completo', 'Varilla'].map((n) => ({ n, v: h('td', {}, '0') }));
  const estadoTxt = h('p', { class: 'nota-estado', role: 'status' });
  app.panel.append(
    texto('Un <b>electroscopio</b> detecta cargas: si sus dos hojas de metal tienen carga del mismo signo, <b>se repelen</b> y se separan.'),
    h('div', { 'data-dock': '' }, segmentado(Object.entries(METODOS).map(([id, m]) => [id, m.n]), metodo, (v) => { metodo = v; armar(); })),
    h('div', { 'data-dock': '' }, segmentado([['plastico', 'Plástico (−)'], ['vidrio', 'Vidrio (+)']], material, (v) => { material = v; armar(); })),
    h('div', { 'data-dock': '' }, rep), estadoTxt,
    h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('thead', {}, h('tr', {}, h('th', {}, 'Parte'), h('th', {}, 'Carga'))),
      h('tbody', {}, ...celdas.map((c) => h('tr', {}, h('td', {}, c.n), c.v)))),
    texto('<b>Predecir y probar:</b> antes de apretar el botón, anote en su cuaderno si las hojas quedarán abiertas y con qué signo. Cambie una sola cosa cada vez (método o varilla) y compare.', 'suave'),
    texto('Electricidad <b>estática</b>: cargas que se acumulan en un cuerpo. <b>Corriente</b>: cargas que circulan por un cable, como en la casa.', 'suave'),
    h('div', { class: 'acciones', 'data-quedar': '' }, boton('Ver fricción: frotar el globo ›', () => app.irModo('experimentos', 'globo'))),
    texto('Modelo: se dibujan muy pocos electrones; en un objeto real se mueven miles de millones.', 'suave'));

  function armar() {
    rep.configurar(METODOS[metodo].pasos);
    preguntado = false;
    palo.material = punta.material = varillas[material];
    // si la persona está leyendo una pregunta, cambiar de método no la reemplaza: la del método nuevo se agrega a la lista cuando toque
    fin.decir(`<b>${METODOS[metodo].n}</b>, con ${VARILLAS[material].n.toLowerCase()}. ¿Qué pasará con las hojas? Apriete <b>Hacer el experimento</b>. También puede arrastrar la varilla.`, '', { conservar: !!(app.anuncio.estadoPreguntas && app.anuncio.estadoPreguntas().abierta) });
  }
  armar();
  app.extra.vida = {
    metodo: () => metodo, varilla: () => material, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso),
    hojas: () => actual.hojas, total: () => actual.n, angulo: () => Math.round(actual.angulo),
    posVarilla: () => varilla.position.toArray(), pasoRep: () => rep.estado().t,
  };

  // cada electrón va hacia su lugar; los que sobran esperan en la varilla o en la tierra
  const vivos = []; // índice de cada electrón dentro del electroscopio
  function poner(dt, e, paso) {
    const nEsfera = BASE + e.esfera, nHojas = BASE + e.hojas, izq = Math.ceil(nHojas / 2);
    const metas = [];
    for (let i = 0; i < nEsfera; i++) metas.push({ p: lugaresEsfera[i] });
    for (let i = 0; i < nHojas; i++) {
      const lado = i < izq ? 0 : 1, n = lado ? i - izq : i, g = hojas[lado];
      metas.push({ p: lugarHoja(lado, n).applyEuler(g.rotation).add(g.position), hoja: lado });
    }
    // de dónde salen o adónde van los que ganan o pierden
    const afuera = metodo === 'contacto' ? varilla.position.clone().add(v3(0.5, 0.2, 0.4)) : v3(-3.3, -1.5, 0.3);
    const k = Math.min(1, dt * 7);
    elec.forEach((m, i) => {
      const meta = metas[i];
      if (meta) {
        if (!m.visible) { m.position.copy(vivos.length ? afuera : meta.p); m.visible = true; }
        m.position.lerp(meta.p, paso < 0 ? 1 : k);
      } else if (m.visible) {
        m.position.lerp(afuera, paso < 0 ? 1 : k);
        if (paso < 0 || m.position.distanceTo(afuera) < 0.25) m.visible = false;
      }
    });
    vivos.length = metas.length;
  }
  elec.forEach((m) => { m.visible = false; });

  /* ---------- arrastrar la varilla por su riel: manda el mismo estado que el reproductor ---------- */
  const H_LEJOS = 0.55 + 1.8;          // hueco con la varilla lejos (cerca = 0)
  const CENTRO = v3(0, CY, 0), PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const _p = new THREE.Vector3();
  const invSuave = (y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (m * m * (3 - 2 * m) < y) a = m; else b = m; } return (a + b) / 2; };
  const huecoDe = (pt) => pt.clone().sub(CENTRO).dot(DIR) - (RE + 0.3); // dónde queda un punto del espacio sobre el riel
  const tocaVarilla = (ray) => ray.intersectObjects([palo, punta], false).length > 0;
  let agarre = null;
  // del lugar de la varilla en el riel al instante del reproductor (la misma curva que usa estado())
  function fijarPorHueco(hueco) {
    const ps = METODOS[metodo].pasos, k = metodo === 'acercar' ? 0.8 : 0.9;
    const minimo = metodo === 'contacto' ? 0 : 0.55;
    hueco = Math.max(minimo, Math.min(H_LEJOS, hueco));
    if (hueco >= 0.55) {
      const cerca = 1 - (hueco - 0.55) / 1.8;
      rep.fijar(ps[0].dur + ps[1].dur * k * invSuave(cerca));
    } else rep.fijar(ps[0].dur + ps[1].dur + ps[2].dur * 0.22 * (1 - hueco / 0.55)); // en «Por contacto» la varilla sigue hasta tocar la esfera
    app.despertar(600);
  }

  return {
    alPasar(ray) { return tocaVarilla(ray); },
    alPresionar(ray) {
      if (!tocaVarilla(ray) || !ray.ray.intersectPlane(PLANO, _p)) return false;
      agarre = { desfase: huecoDe(varilla.position) - huecoDe(_p) };
      app.despertar(600);
      return true;
    },
    alArrastrar(ray) {
      if (!agarre || !ray.ray.intersectPlane(PLANO, _p)) return;
      fijarPorHueco(huecoDe(_p) + agarre.desfase);
    },
    alSoltar() { agarre = null; },
    actualizar(dt) {
      const r = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = r.nuevo ? 0 : r.paso, k = r.nuevo ? 0 : r.k;
      const e = estado(metodo, material, paso, r.fin ? 1 : k);
      actual = e;
      const a = e.angulo * Math.PI / 180;
      hojas[0].rotation.z = -a; hojas[1].rotation.z = a;
      hojas[0].position.x = -0.46; hojas[1].position.x = 0.46;
      // la varilla: desde lejos hasta casi tocar; en el paso de contacto se apoya en la esfera
      let hueco = 0.55 + (1 - e.cerca) * 1.8;
      if (metodo === 'contacto' && paso === 2) hueco = 0.55 * (1 - Math.min(1, k / 0.22));
      const tip = DIR.clone().multiplyScalar(RE + 0.3 + hueco).add(v3(0, CY, 0));
      varilla.position.copy(tip);
      const signo = e.varilla > 0 ? 'neg' : 'pos';
      cargasVarilla.forEach((c, i) => {
        const hay = i < Math.round(Math.abs(e.varilla) / 2);
        c.neg.visible = hay && signo === 'neg'; c.pos.visible = hay && signo === 'pos';
      });
      dedo.visible = e.dedo;
      poner(dt, e, r.nuevo ? -1 : paso);
      escribir(tl, eVarilla, `varilla de ${material === 'plastico' ? 'plástico' : 'vidrio'} (${VARILLAS[material].carga})`);
      eVarilla.position.set(tip.x + 2.2, tip.y - 0.75, 0.5);
      escribir(tl, eEsfera, `esfera: ${txCarga(e.esfera)}`);
      escribir(tl, eHojas, `hojas: ${txCarga(e.hojas)} · ${e.angulo > 4 ? 'separadas' : 'juntas'}`);
      [e.esfera, e.hojas, e.n, e.varilla].forEach((v, i) => { const t = i === 3 ? (v > 0 ? 'negativa (−)' : 'positiva (+)') : txCarga(v); if (celdas[i].v.textContent !== t) celdas[i].v.textContent = t; });
      ponerTexto(estadoTxt, frase(metodo, material, paso));
      estadoTxt.hidden = false;
      if (r.fin && !preguntado) { preguntado = true; fin.preguntar(metodo); }
      if (!r.fin && preguntado) { preguntado = false; fin.ocultar(); }
    },
    caja: () => caja,
    salir() { tl.salir(); fin.quitar(); },
  };
}
