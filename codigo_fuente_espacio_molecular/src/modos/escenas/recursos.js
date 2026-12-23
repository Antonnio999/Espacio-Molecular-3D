// OA 15 · Recursos de Chile: cobre, litio, salitre y yodo. Un mapa de todo Chile (silueta y 16 regiones reales de la BCN) con dónde
// está cada recurso y tres pasos del mineral al uso. Fase 10B: mapa completo, rótulo de la región al pasar o tocar y gráfico del litio.
import * as THREE from 'three';
import { h, boton, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, flecha, COLOR_FUERTE } from './estequio_comun.js';
import { RECURSOS } from './atomos_datos.js';
import { graficoProduccionLitio } from './litio.js';
import MAPA from '../../data/mapa_chile_datos.js';
import { ubicar, proyector, CAJA } from '../../mapa_chile_calc.js';

const MX = -3.6, ALTO_MAPA = 7.3, LON0 = -71; // dónde está el mapa y cuánto mide de alto (el proyector lo hace llenar ese alto)
const proy = proyector(ALTO_MAPA, LON0);
const enMapa = (lon, lat) => { const [x, y] = proy(lon, lat); return v3(MX + x, y, 0); };
// el camino de vuelta: punto del plano del mapa → [lon, lat]
const desdeMapa = (x, y) => { const k = ALTO_MAPA / (CAJA.lat1 - CAJA.lat0); return [(x - MX) / (k * Math.cos(30 * Math.PI / 180)) + LON0, y / k + (CAJA.lat0 + CAJA.lat1) / 2]; };
const CORTO = { 15: 'Arica y Parinacota', 1: 'Tarapacá', 2: 'Antofagasta', 3: 'Atacama', 4: 'Coquimbo', 5: 'Valparaíso', 13: 'Metropolitana', 6: 'O’Higgins', 7: 'Maule', 16: 'Ñuble', 8: 'Biobío', 9: 'La Araucanía', 14: 'Los Ríos', 10: 'Los Lagos', 11: 'Aysén', 12: 'Magallanes' };
const TINTAS = ['#E3C89A', '#D9BC86', '#EAD3AB', '#D2B478']; // vecinas con tinta distinta
const COLOR = { cobre: '#C87A4A', litio: '#4FA9C9', salitre: '#D9D3C4', yodo: '#5B3A7A' };
const ELEM = { cobre: ['Cu', 'Cu'], litio: ['Li', 'Li'], salitre: ['N', 'O', 'Na'], yodo: ['I', 'I'] };
const X = [-0.9, 2.15, 5.2]; // las tres estaciones

function piedra(tl, g, color, vetas, vetaColor) {
  const m = tl.malla(tl.guardar(new THREE.DodecahedronGeometry(0.85, 0)), tl.mat({ color, roughness: 0.9, flatShading: true }), 0, 0, 0, g);
  m.scale.set(1.1, 0.85, 0.9); m.rotation.set(0.3, 0.5, 0.1);
  const v = tl.mat({ color: vetaColor, roughness: 0.4, metalness: 0.3 });
  for (let i = 0; i < vetas; i++) tl.bola(0.09 + 0.08 * azar(i, 3), v, (azar(i, 1) - 0.5) * 1.2, (azar(i, 2) - 0.5) * 0.9, 0.62, g);
}
function monton(tl, g, color) {
  const m = tl.mat({ color, roughness: 0.95 });
  const c = tl.malla(tl.guardar(new THREE.ConeGeometry(0.95, 1.0, 36)), m, 0, -0.15, 0, g); c.scale.z = 0.8;
  for (let i = 0; i < 16; i++) tl.bola(0.07, m, (azar(i, 4) - 0.5) * 1.9, -0.62, 0.2 + azar(i, 5) * 0.6, g);
}
function cristales(tl, g, color, metal = 0.1) {
  const m = tl.mat({ color, roughness: 0.25, metalness: metal, flatShading: true });
  const geo = tl.guardar(new THREE.OctahedronGeometry(1, 0));
  [[0, 0, 0.55], [-0.6, -0.3, 0.38], [0.6, -0.25, 0.42], [0.15, -0.5, 0.3], [-0.25, 0.45, 0.28]].forEach(([x, y, r], i) => { const c = tl.malla(geo, m, x, y, 0.2, g); c.scale.setScalar(r); c.rotation.set(i, i * 0.7, i * 0.4); });
}
const DIBUJOS = {
  cobre: [
    (tl, g) => piedra(tl, g, '#6E6259', 12, '#3E9B7A'),
    (tl, g) => monton(tl, g, '#4C4A44'),
    (tl, g) => {
      const cu = tl.mat({ color: '#C87A4A', metalness: 0.65, roughness: 0.3 });
      for (let i = 0; i < 3; i++) tl.caja(1.5, 0.14, 0.9, cu, i * 0.1 - 0.1, -0.5 + i * 0.2, 0, g);
      const t = tl.toro(0.45, 0.09, cu, 0, 0.6, 0, g); t.rotation.y = 0.5;
    },
  ],
  litio: [
    (tl, g) => {
      tl.cil(1.05, 0.3, tl.mat({ color: '#E9E4D8' }), 0, -0.4, 0, g);
      tl.cil(0.85, 0.12, tl.mat({ color: '#4FC3C9', roughness: 0.15 }), 0, -0.2, 0, g);
      g.rotation.x = 0.45;
    },
    (tl, g) => monton(tl, g, '#F4F2EC'),
    (tl, g) => {
      tl.cil(0.5, 1.4, tl.mat({ color: '#3A4252', metalness: 0.4 }), 0, 0, 0, g);
      tl.cil(0.52, 0.5, tl.mat({ color: '#4FA9C9' }), 0, -0.1, 0, g);
      tl.cil(0.18, 0.18, tl.mat({ color: '#C9D1DE', metalness: 0.7 }), 0, 0.8, 0, g);
    },
  ],
  salitre: [
    (tl, g) => piedra(tl, g, '#A8855F', 10, '#F4F2EC'),
    (tl, g) => cristales(tl, g, '#F4F2EC'),
    (tl, g) => {
      tl.caja(0.95, 1.2, 0.5, tl.mat({ color: '#C9A06A' }), -0.45, -0.1, 0, g);
      const v = tl.mat({ color: '#3E9B4F' });
      tl.cil(0.05, 1.1, v, 0.65, -0.15, 0, g);
      [-1, 1].forEach((s) => { const b = tl.bola(1, v, 0.65 + s * 0.24, 0.2 + s * 0.12, 0, g); b.scale.set(0.28, 0.12, 0.14); b.rotation.z = s * 0.6; });
      tl.caja(0.55, 0.2, 0.5, tl.mat({ color: '#7A5230' }), 0.65, -0.62, 0, g);
    },
  ],
  yodo: [
    (tl, g) => piedra(tl, g, '#A8855F', 8, '#7A4FA0'),
    (tl, g) => cristales(tl, g, '#3A2352', 0.6),
    (tl, g) => {
      const vidrio = tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.55, depthWrite: false });
      tl.cil(0.35, 0.95, vidrio, -0.5, -0.15, 0, g); tl.cil(0.33, 0.6, tl.mat({ color: '#F4F2EC' }), -0.5, -0.3, 0, g);
      tl.cil(0.37, 0.18, tl.mat({ color: '#C8323C' }), -0.5, 0.42, 0, g);
      tl.cil(0.32, 0.8, tl.mat({ color: '#7A3D14' }), 0.55, -0.22, 0, g); tl.cil(0.14, 0.3, tl.mat({ color: '#2B2B2B' }), 0.55, 0.32, 0, g);
    },
  ],
};

export function escenaRecursos(app, grupo) {
  const caja = cajaDe(-8.15, -3.85, 6.6, 3.85);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 35);
  const fin = cierre(app, 'vida/recursos', [
    { id: 'salitre', q: 'El salitre del norte de Chile, ¿es un elemento?', op: ['No: es un compuesto (nitrato de sodio y de potasio)', 'Sí, es el elemento nitrógeno', 'Sí, es un metal'], ok: 0,
      si: 'Lleva nitrógeno, oxígeno y sodio o potasio unidos. Por eso sirve de fertilizante.', no: 'Mire su fórmula en el panel: ¿cuántos elementos tiene?' },
    { id: 'yodo', q: '¿De dónde se obtiene el yodo chileno?', op: ['Del caliche del Norte Grande', 'De las algas de las playas del sur', 'De las minas de carbón'], ok: 0,
      si: 'El mismo mineral del que salía el salitre.', no: 'Mire el primer paso y el mapa.' },
  ], { unaVez: true });
  const rep = reproductor({ pasos: [{ t: 'Mineral', dur: 2.6 }, { t: 'Producto', dur: 2.6 }, { t: 'Uso', dur: 2.6 }], accion: { texto: 'Del mineral al uso', icono: IC.play } });

  // mar, silueta de Chile (extruida) y las 16 regiones encima, cada una con su contorno y una línea fina en relieve
  tl.caja(3.9, 7.7, 0.1, tl.mat({ color: '#CFE4F6' }), MX - 0.25, 0, -0.45);
  const aShape = (anillo) => new THREE.Shape(anillo.map(([lon, lat]) => { const p = enMapa(lon, lat); return new THREE.Vector2(p.x, p.y); }));
  tl.malla(tl.guardar(new THREE.ExtrudeGeometry(MAPA.silueta.map(aShape), { depth: 0.3, bevelEnabled: false })), tl.mat({ color: '#CDB083', roughness: 0.9 }), 0, 0, -0.3);
  const matLinea = tl.guardar(new THREE.LineBasicMaterial({ color: '#7A6745' }));
  const regiones = MAPA.regiones.map((r, i) => {
    const mat = tl.mat({ color: TINTAS[i % TINTAS.length], roughness: 0.9, emissive: new THREE.Color('#F59E0B'), emissiveIntensity: 0 });
    const malla = tl.malla(tl.guardar(new THREE.ExtrudeGeometry(r.anillos.map(aShape), { depth: 0.05, bevelEnabled: false })), mat, 0, 0, 0);
    malla.userData.region = r.codigo;
    r.anillos.forEach((an) => {
      const pts = an.map(([lon, lat]) => { const p = enMapa(lon, lat); return new THREE.Vector3(p.x, p.y, 0.058); });
      const lin = new THREE.LineLoop(tl.guardar(new THREE.BufferGeometry().setFromPoints(pts)), matLinea); lin.raycast = () => {}; tl.raiz.add(lin);
    });
    return { codigo: r.codigo, mat, malla };
  });
  const ref = tl.mat({ color: '#5B667A' });
  [['Arica', -70.3, -18.5], ['Santiago', -70.65, -33.45]].forEach(([n, lon, lat]) => {
    const p = enMapa(lon, lat); tl.bola(0.07, ref, p.x, p.y, 0.1);
    rotulo(tl, n, p.x - 0.3, p.y, { prio: 1, lado: 'der' }).userData.ancla = v3(p.x, p.y, 0.1);
  });
  // rótulo de la región: uno solo, que aparece al pasar o tocar (no todos a la vez); queda arriba del punto para no tapar la marca
  const rotRegion = rotulo(tl, ' ', MX, 0, { prio: 4, z: 0.7, extra: { color: '#FFFFFF', fondo: '#8A5A2E', borde: '#8A5A2E' } });
  rotRegion.visible = false;
  let sobre = null, fijo = null;
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05), _p = new THREE.Vector3();
  const regionBajo = (ray) => {
    if (!ray.ray.intersectPlane(plano, _p)) return null;
    const [lon, lat] = desdeMapa(_p.x, _p.y), cod = ubicar(MAPA, lon, lat, 0.04);
    return cod == null ? null : { cod, x: _p.x, y: _p.y };
  };
  function marcar(hit) {
    const cod = hit ? hit.cod : null;
    regiones.forEach((r) => { r.mat.emissiveIntensity = r.codigo === cod ? 0.45 : 0; });
    rotRegion.visible = !!hit;
    if (hit) { escribir(tl, rotRegion, CORTO[cod] || ''); rotRegion.userData.minPx = 20; rotRegion.position.set(hit.x - 0.1, hit.y + 0.62, 0.7); }
    if (app.despertar) app.despertar(400);
  }

  let actual = RECURSOS[0], sub = null, tls = null, obj = null, listo = false;
  const car = carrusel(app, { etiqueta: 'Recurso', valor: actual.id, unidad: 'recursos', alCambiar: (id) => poner(id), items: RECURSOS.map((r) => ({ id: r.id, t: r.n, mini: miniAtomos(ELEM[r.id]) })) });
  const datos = h('p', { class: 'ptxt' });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const verLitio = h('div', { class: 'acciones', 'data-quedar': '' }, boton('Ver litio: del salar a la batería ›', () => app.irModo('entorno', 'litio')));
  const grafLitio = h('div', { class: 'psec' }, h('h3', { class: 'ptit' }, 'Producción de litio 2022'), graficoProduccionLitio());
  app.panel.append(
    texto('Chile es un gran productor mundial de varios elementos y compuestos. ¿Dónde están y para qué sirven?'),
    h('div', { 'data-dock': '' }, car, rep), estado, datos, grafLitio, verLitio,
    texto('Participación mundial según el Servicio Geológico de EE. UU. (USGS), datos de 2024. Mapa simplificado de la capa oficial de regiones de la BCN. Toque una región para ver su nombre.', 'suave'));

  function poner(id) {
    actual = RECURSOS.find((r) => r.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    // lugares en el mapa, con su nombre a la izquierda y una línea que los une
    const pin = tls.mat({ color: COLOR[id], emissive: new THREE.Color(COLOR[id]), emissiveIntensity: 0.35 });
    const borde = tls.mat({ color: '#17202E' });
    const lugares = [...actual.lugares].sort((a, b) => b[2] - a[2]);
    let yAnt = 9;
    const pines = lugares.map(([n, lon, lat]) => {
      const p = enMapa(lon, lat);
      const g = new THREE.Group(); g.position.set(p.x, p.y, 0.15); tls.raiz.add(g);
      tls.bola(0.2, borde, 0, 0, -0.03, g); tls.bola(0.17, pin, 0, 0, 0.05, g);
      const y = Math.min(p.y, yAnt - 0.72); yAnt = y;
      rotulo(tls, n, -5.05, y, { prio: 2, lado: 'der' }).userData.ancla = v3(p.x, p.y, 0.15); // el punto del mapa hace de ancla: tapa la punta de la línea
      return g;
    });
    // las tres estaciones
    const est = X.map((x, i) => {
      const g = new THREE.Group(); g.position.set(x, 0.3, 0); tls.raiz.add(g);
      const m = new THREE.Group(); g.add(m);
      DIBUJOS[id][i](tls, m);
      rotulo(tls, actual.pasos[i], x, -1.45, { prio: 2 });
      const aro = tls.toro(1.25, 0.05, tls.mat({ color: '#F59E0B', emissive: new THREE.Color('#7A4A00') }), x, 0.3, -0.4);
      return { g, m, aro };
    });
    const flechas = [0, 1].map((i) => flecha(tls, [X[i] + 1.3, 0.3, 0], [X[i + 1] - 1.3, 0.3, 0], { deLetrero: true })); // con los letreros en «Ninguno» el mapa queda limpio
    rotulo(tls, `${actual.n} · ${actual.tipo}`, X[1], 2.75, { prio: 3, extra: COLOR_FUERTE });
    obj = { pines, est, flechas };
    datos.innerHTML = `<b>${actual.n}.</b> Chile: ${actual.parte}.<br><b>Dónde:</b> ${actual.donde}<br><b>Para qué:</b> ${actual.uso}<br><b>Cuidado:</b> ${actual.cuidado}`;
    verLitio.hidden = id !== 'litio'; grafLitio.style.display = id === 'litio' ? '' : 'none';
    rep.reiniciar(); listo = false;
    car.poner(id);
    fin.decir(`<b>${actual.n}.</b> Busque los puntos en el mapa y apriete <b>Del mineral al uso</b>.`);
    if (app.despertar) app.despertar(600);
  }
  poner(actual.id);
  app.extra.vida = { recurso: () => actual.id, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), pines: () => obj.pines.length };
  // para las pruebas: regiones dibujadas, qué región hay bajo un punto y dónde cae un punto en el espacio
  app.extra.recursos = { regiones: () => regiones.length, ubicar: (lon, lat) => ubicar(MAPA, lon, lat, 0.04), punto: (lon, lat) => enMapa(lon, lat).toArray(), fijo: () => fijo, rotulo: () => (rotRegion.visible ? rotRegion.userData.dice : ''), fuente: () => MAPA.fuente };
  let reloj = 0;
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = e.nuevo ? -1 : e.paso;
      obj.est.forEach((s, i) => {
        s.aro.visible = paso === i;
        s.m.rotation.y = paso === i ? Math.sin(reloj * 1.6) * 0.45 : 0;
        s.g.scale.setScalar(paso === i ? 1 + 0.12 * enTramo(e.k, 0, 0.3) : 1);
      });
      obj.flechas.forEach((f, i) => f.encender(paso > i));
      obj.pines.forEach((p, i) => p.scale.setScalar(1 + 0.14 * Math.sin(reloj * 3.5 + i)));
      ponerTexto(estado, e.nuevo ? 'Tres pasos: del mineral al uso.' : `${e.paso + 1} de 3 · ${actual.pasos[e.paso]}`);
      estado.hidden = false;
      if (e.fin && !listo) { listo = true; if (actual.id === 'salitre' || actual.id === 'yodo') fin.preguntar(actual.id); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    // al pasar el mouse: la región se ilumina y muestra su nombre; al tocar, se queda hasta tocar otra cosa
    alPasar(ray) { const hit = regionBajo(ray); sobre = hit; marcar(hit || (fijo && fijo.cod != null ? fijo : null)); return hit ? 'pointer' : false; },
    alTocar(ray) { const hit = regionBajo(ray); fijo = hit; marcar(hit); return !!hit; },
    caja: () => caja,
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
