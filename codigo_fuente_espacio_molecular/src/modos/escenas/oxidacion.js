// OA 17 · Oxidación de metales: el experimento de los tres clavos (¿qué necesita el hierro para oxidarse?), una placa de acero un año en la costa y en la
// altura (hierro.js, 1.7.0) y cómo se protege un clavo (pintura, aceite y galvanizado) en agua con sal.
import * as THREE from 'three';
import { h, seccion, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { azar } from './reac_comun.js';
import { tuboEnsayo, gradilla, mesa, geoClavo, geoCorcho, cristales, geoLiquido } from '../../piezas.js';
import { costa } from './hierro.js';

const DIAS = [{ t: 'Día 1', dur: 3 }, { t: 'Día 3', dur: 3 }, { t: 'Día 10', dur: 3.5 }];
// días que han pasado según el instante del reproductor (cada paso llega a su día)
const diasEn = (t) => (t <= 3 ? t / 3 : t <= 6 ? 1 + 2 * (t - 3) / 3 : 3 + 7 * Math.min(1, (t - 6) / 3.5));
const diaDe = (dias) => `Día ${Math.floor(dias + 0.01)}`; // al terminar un tramo faltan milésimas para el día siguiente: ya se cuenta
const PISO = -2.8;

// un clavo que se va cubriendo de herrumbre; poner(cuánto, color del metal)
// Parten todos iguales y limpios: la herrumbre solo aparece con el paso de los días
const ZINC_OPACO = new THREE.Color('#E6E8EA'), HIERRO = '#9AA3B4', HERRUMBRE = new THREE.Color('#8A5638');
function clavo(tl, padre, semilla, geo) {
  const g = new THREE.Group(); padre.add(g);
  const hierro = tl.mat({ color: HIERRO, metalness: 0.7, roughness: 0.32 }), base = new THREE.Color(HIERRO);
  tl.malla(geo, hierro, 0, 0, 0, g);
  const costras = cristales(tl, { tipo: 'grano', n: 190, material: tl.mat({ color: '#94481F', roughness: 1, flatShading: true }), semilla, enAgua: true, padre: g });
  return {
    g, hierro, base,
    oxidar(q) {
      hierro.color.copy(base).lerp(HERRUMBRE, 0.9 * q); hierro.metalness = 0.7 - 0.5 * q; hierro.roughness = 0.32 + 0.5 * q;
      costras.poner((i) => {
        if (azar(i, semilla) > q) return null;
        const a = azar(i, semilla + 1) * 6.28, y = -1.45 + 2.85 * azar(i, semilla + 2);
        return [Math.cos(a) * 0.13, y, Math.sin(a) * 0.13, 0.035 + 0.055 * azar(i, semilla + 3) * q];
      });
    },
  };
}

const AGUA = '#A9D3F0', AGUA_OXIDO = new THREE.Color('#C9884A'), R = 0.85, ALTO = 4.5;
// los tubos, parados en su gradilla sobre el mesón. El clavo se apoya en la pared del tubo, como queda al soltarlo
function montaje(tl, xs, ancho) {
  mesa(tl, { ancho, fondo: 3.1, alto: 0.3, y: PISO - 0.22, apoyos: [[0, 0, ancho * 0.42, 1.2]] });
  gradilla(tl, xs, R, { y: PISO - 0.22, alto: 4.24 });
}
const fondoTubo = (x, z) => R - Math.sqrt(Math.max(0, 0.78 * 0.78 - x * x - z * z)); // altura del fondo redondo, por dentro
const inclinar = (c) => { c.g.position.set(0.04, 1.88, 0); c.g.rotation.z = 0.2; };

function tresClavos(app, fin) {
  return (tl, zona) => {
    const clics = crearClickeables(app);
    montaje(tl, [-4.3, 0, 4.3], 13.2);
    const goma = tl.mat({ color: '#4A5568', roughness: 0.7 }), geoTapon = tl.guardar(geoCorcho(R * 0.94, 0.62)), forma = tl.guardar(geoClavo());
    const TUBOS = [
      { id: 'seco', t: 'Tubo 1 · Aire seco\n(con sal que quita la humedad)', oxida: 0 },
      { id: 'sinaire', t: 'Tubo 2 · Agua sin aire\n(hervida y con aceite encima)', oxida: 0 },
      { id: 'ambos', t: 'Tubo 3 · Agua y aire\n(queda a medio llenar)', oxida: 1 },
    ];
    let prediccion = null;
    const tubos = TUBOS.map((d, i) => {
      const x = (i - 1) * 4.3;
      const { g, liq: lleno } = tuboEnsayo(tl, { r: R, alto: ALTO, x, y: PISO, color: d.id === 'seco' ? null : AGUA });
      const c = clavo(tl, g, 3 + i * 7, forma); inclinar(c);
      const liq = lleno && lleno.mat;
      if (d.id === 'seco') { // granos de cloruro de calcio, que quita la humedad
        cristales(tl, { tipo: 'grano', n: 46, color: '#DCE4EE', semilla: 4, padre: g }).poner((k) => { const a = k * 2.4, q = 0.6 * Math.sqrt(azar(k, 3)), px = Math.cos(a) * q, pz = Math.sin(a) * q; return [px, fondoTubo(px, pz) + 0.09 + azar(k, 4) * 0.2, pz, 0.1]; });
      } else lleno.nivel(d.id === 'ambos' ? 2.3 : 3.42); // a medio llenar, el clavo queda en el agua y también en el aire
      if (d.id === 'sinaire') { // la capa de aceite, que no deja entrar el aire
        const capa = tl.guardar(geoLiquido([[0, 3.44], [0.797, 3.44], [0.797, 3.82]]));
        tl.malla(capa, tl.mat({ color: '#DDBB45', transparent: true, opacity: 0.6, roughness: 0.06, depthWrite: false, vertexColors: true }), 0, 0, 0, g).renderOrder = 2.2;
      }
      if (d.id !== 'ambos') tl.malla(geoTapon, goma, 0, ALTO, 0, g);
      const posos = cristales(tl, { tipo: 'grano', n: 26, material: tl.mat({ color: '#9C4A1C', roughness: 1, flatShading: true }), semilla: 8, enAgua: true, padre: g });
      tl.cartel(d.t, 0.76, x, PISO - 1.3, 1);
      const marca = tl.cartel('Mi predicción', 0.4, x, 2.6, 0.8, { color: '#FFFFFF', fondo: '#1E6BFF', borde: '#1E6BFF' });
      marca.visible = false;
      clics.agregar(g, { nombre: 'Predecir: este clavo se oxidará', punto: null, alClic: () => { prediccion = d.id; tubos.forEach((q) => { q.marca.visible = q.id === prediccion; }); } });
      return { ...d, g, c, liq, posos, marca };
    });
    const reloj = tl.cartel('Día 0', 0.52, 0, 3.55, 0);
    const rep = reproductor({ pasos: DIAS, accion: { texto: 'Pasan los días', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Tres clavos de hierro iguales durante 10 días. <b>¿Cuál se oxidará?</b> Toque un tubo para predecir.'),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('Ecuación de la herrumbre:<br><b>4 Fe + 3 O₂ + 2n H₂O → 2 Fe₂O₃·nH₂O</b>'),
      texto('Los días van muy acelerados.', 'suave'));
    fin.decir('Prediga: toque el tubo cuyo clavo se oxidará. Luego apriete <b>Pasan los días</b>.');
    let t = 0, listo = false;
    app.extra.vida = { parte: 'clavos', oxido: () => tubos.map((q) => q.q || 0), prediccion: () => prediccion, t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.2, PISO - 1.85, 7.2, 3.9, 1.2),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const dias = diasEn(e.t);
        tubos.forEach((v) => {
          v.q = v.oxida * +Math.pow(dias / 10, 0.7).toFixed(3);
          v.c.oxidar(v.q);
          if (v.liq) v.liq.color.set(AGUA).lerp(AGUA_OXIDO, 0.75 * v.q);
          v.posos.poner((i) => { if (azar(i, 9) > v.q - 0.2) return null; const a = i * 2.4, q = 0.55 * Math.sqrt(azar(i, 10)), px = Math.cos(a) * q, pz = Math.sin(a) * q; return [px, fondoTubo(px, pz) + 0.05 + 0.08 * azar(i, 11), pz, 0.07]; });
        });
        tl.escribir(reloj, diaDe(dias));
        ponerTexto(estado, e.fin
          ? `Solo se oxidó el clavo con agua y aire.${prediccion ? (prediccion === 'ambos' ? ' ¡Predijo bien!' : ' Usted predijo otro tubo: ¿qué le faltaba?') : ''}`
          : e.nuevo ? 'Los tres clavos parten brillantes.' : 'Mire qué clavo cambia de color.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('oxido'); }
        if (!e.fin) listo = false;
        clics.actualizar(dt, ahora);
      },
      salir() { clics.limpiar(); },
    };
  };
}

function proteger(app, fin) {
  return (tl, zona) => {
    montaje(tl, [-5.4, -1.8, 1.8, 5.4], 15.2);
    const forma = tl.guardar(geoClavo());
    const CASOS = [
      { id: 'nada', t: 'Sin protección', q: 1 },
      { id: 'pintado', t: 'Pintado', q: 0, color: '#1D5FD6' },
      { id: 'aceite', t: 'Con aceite', q: 0.08, color: '#C9A227' },
      { id: 'zinc', t: 'Galvanizado\n(cubierto de zinc)', q: 0, color: '#C3CBD6' },
    ];
    const tubos = CASOS.map((d, i) => {
      const x = (i - 1.5) * 3.6;
      const { g, liq: lleno } = tuboEnsayo(tl, { r: R, alto: ALTO, x, y: PISO, color: AGUA }); lleno.nivel(2.9);
      const c = clavo(tl, g, 11 + i * 5, forma); inclinar(c);
      if (d.color) c.base.set(d.color);
      tl.cartel(d.t, d.id === 'zinc' ? 0.84 : 0.46, x, PISO - (d.id === 'zinc' ? 1.3 : 1.12), 1);
      return { ...d, g, c, liq: lleno.mat };
    });
    const reloj = tl.cartel('Día 0 · agua con sal', 0.52, 0, 3.4, 0);
    const rep = reproductor({ pasos: DIAS, accion: { texto: 'Pasan los días', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Cuatro clavos en <b>agua con sal</b>, que acelera la oxidación (por eso en la costa los metales se oxidan antes).'),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('En Chile se usa acero galvanizado en techos y rejas: el zinc se oxida primero y forma una capa que protege al hierro.', 'suave'));
    fin.decir('Apriete <b>Pasan los días</b> y compare las cuatro protecciones.');
    let listo = false;
    app.extra.vida = { parte: 'proteger', oxido: () => tubos.map((v) => v.ox || 0), t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.7, PISO - 1.85, 7.7, 3.8, 1.2),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const dias = diasEn(e.t), f = Math.pow(dias / 10, 0.7);
        tubos.forEach((v) => {
          v.ox = +(v.q * f).toFixed(3);
          if (v.id === 'zinc') v.c.base.set('#C3CBD6').lerp(ZINC_OPACO, f); // el zinc se pone opaco y claro: se oxida él primero
          v.c.oxidar(v.ox);
          if (v.color) { v.c.hierro.metalness = v.id === 'pintado' ? 0.05 : 0.6; v.c.hierro.roughness = v.id === 'aceite' ? 0.08 : 0.4; }
          v.liq.color.set(AGUA).lerp(AGUA_OXIDO, 0.75 * v.ox);
        });
        tl.escribir(reloj, `${diaDe(dias)} · agua con sal`);
        ponerTexto(estado, e.fin ? 'El clavo sin protección se llenó de herrumbre; los protegidos casi no cambiaron.' : e.nuevo ? 'Mismo hierro, distinta capa por fuera.' : 'Compare el color de cada clavo.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('proteger'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

export function escenaOxidacion(app, grupo) {
  app.limitarGiro(v3(0, 0.14, 1), 65);
  const fin = cierre(app, 'cotidianas/oxidacion', [
    { id: 'oxido', q: '¿Qué necesita el hierro para oxidarse?', op: ['Agua y oxígeno juntos', 'Solo agua', 'Solo aire seco'], ok: 0,
      si: 'Faltando uno de los dos, el clavo casi no cambia. La herrumbre es una sustancia nueva.', no: 'Compare los tres tubos: ¿qué tiene solo el que se oxidó?' },
    { id: 'proteger', q: '¿Por qué pintar un clavo evita que se oxide?', op: ['La capa impide que lleguen el agua y el oxígeno', 'La pintura enfría el hierro', 'La pintura transforma el hierro en plástico'], ok: 0,
      si: 'Si la pintura se raya, el óxido parte justo ahí.', no: 'Recuerde qué se necesita para oxidar.' },
  ]);
  const esc = conPartes(app, grupo, [['clavos', 'Los 3 clavos', tresClavos(app, fin)], ['costa', 'Costa y altura', costa(app, fin)], ['proteger', 'Cómo protegerlo', proteger(app, fin)]], { titulo: 'Oxidación' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
