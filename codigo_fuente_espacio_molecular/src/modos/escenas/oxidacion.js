// OA 17 · Oxidación de metales: el experimento de los tres clavos (¿qué necesita el hierro para oxidarse?)
// y cómo se protege un clavo (pintura, aceite y galvanizado) en agua con sal.
import * as THREE from 'three';
import { h, seccion, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, nube, azar } from './reac_comun.js';
import { vidrio, agua } from './util.js';

const DIAS = [{ t: 'Día 1', dur: 3 }, { t: 'Día 3', dur: 3 }, { t: 'Día 10', dur: 3.5 }];
// días que han pasado según el instante del reproductor (cada paso llega a su día)
const diasEn = (t) => (t <= 3 ? t / 3 : t <= 6 ? 1 + 2 * (t - 3) / 3 : 3 + 7 * Math.min(1, (t - 6) / 3.5));
const PISO = -2.8;

// un clavo que se va cubriendo de herrumbre; poner(cuánto, color del metal)
function clavo(tl, padre, semilla) {
  const g = new THREE.Group(); padre.add(g);
  const hierro = tl.mat({ color: '#9AA3B4', metalness: 0.7, roughness: 0.32 });
  tl.cil(0.14, 2.7, hierro, 0, 0, 0, g);
  tl.cil(0.36, 0.13, hierro, 0, 1.4, 0, g);
  tl.cil(0, 0.42, hierro, 0, -1.54, 0, g, { rb: 0.14 }).rotation.z = Math.PI;
  const oxido = tl.mat({ color: '#9C4A1C', roughness: 1 });
  const costras = nube(tl, 70, oxido, g);
  return {
    g, hierro,
    oxidar(q) {
      costras.poner((i) => {
        if (azar(i, semilla) > q) return null;
        const a = azar(i, semilla + 1) * 6.28, y = -1.45 + 2.85 * azar(i, semilla + 2);
        return [Math.cos(a) * 0.14, y, Math.sin(a) * 0.14, 0.045 + 0.08 * azar(i, semilla + 3) * q];
      });
    },
  };
}

// tubo de ensayo: el origen queda en la base
function tubo(tl, vid, x) {
  const g = new THREE.Group(); g.position.set(x, PISO, 0); tl.raiz.add(g);
  tl.cil(0.85, 3.9, vid, 0, 2.55, 0, g, { abierto: true }).renderOrder = 4;
  const fondo = tl.malla(tl.guardar(new THREE.SphereGeometry(0.85, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), vid, 0, 0.62, 0, g); fondo.renderOrder = 4;
  const aro = tl.toro(0.85, 0.05, tl.mat({ color: '#9FB6CF', metalness: 0.2 }), 0, 4.5, 0, g); aro.rotation.x = Math.PI / 2;
  return g;
}

function tresClavos(app, fin) {
  return (tl, zona) => {
    const clics = crearClickeables(app);
    const vid = tl.guardar(vidrio()); vid.opacity = 0.25;
    const goma = tl.mat({ color: '#3A4558', roughness: 0.7 }), madera = tl.mat({ color: '#B98B5E', roughness: 0.8 });
    tl.caja(12, 0.25, 1.9, madera, 0, PISO - 0.15, 0);
    const TUBOS = [
      { id: 'seco', t: 'Tubo 1 · Aire seco\n(con sal que quita la humedad)', oxida: 0 },
      { id: 'sinaire', t: 'Tubo 2 · Agua sin aire\n(hervida y con aceite encima)', oxida: 0 },
      { id: 'ambos', t: 'Tubo 3 · Agua y aire\n(queda a medio llenar)', oxida: 1 },
    ];
    let prediccion = null;
    const tubos = TUBOS.map((d, i) => {
      const x = (i - 1) * 4.3;
      const g = tubo(tl, vid, x);
      const c = clavo(tl, g, 3 + i * 7); c.g.position.set(0, 1.75, 0); c.g.rotation.z = 0.14;
      let liq = null;
      if (d.id === 'seco') {
        const granos = tl.mat({ color: '#EAF2FA', roughness: 0.9 });
        for (let k = 0; k < 34; k++) tl.bola(0.11, granos, (azar(k, 2) - 0.5) * 1.1, 0.08 + azar(k, 3) * 0.3, (azar(k, 4) - 0.5) * 0.8, g);
        tl.cil(0.88, 0.3, goma, 0, 4.55, 0, g);
      } else {
        liq = tl.guardar(agua('#6FB4EC', 0.34));
        tl.cil(0.8, 3, liq, 0, 1.55, 0, g).renderOrder = 2;
        if (d.id === 'sinaire') { tl.cil(0.8, 0.34, tl.guardar(agua('#E8C531', 0.75)), 0, 3.22, 0, g).renderOrder = 3; tl.cil(0.88, 0.3, goma, 0, 4.55, 0, g); }
      }
      const posos = nube(tl, 18, tl.mat({ color: '#9C4A1C', roughness: 1 }), g);
      tl.cartel(d.t, 0.76, x, PISO - 1.02, 1);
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
      caja: () => cajaDe(-7.2, PISO - 1.6, 7.2, 3.9, 1.2),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const dias = diasEn(e.t);
        tubos.forEach((v) => {
          v.q = v.oxida * +Math.pow(dias / 10, 0.7).toFixed(3);
          v.c.oxidar(v.q);
          if (v.liq) v.liq.color.set('#6FB4EC').lerp(new THREE.Color('#C9884A'), 0.75 * v.q);
          v.posos.poner((i) => (azar(i, 9) > v.q - 0.2 ? null : [(azar(i, 10) - 0.5) * 1.1, 0.16 + 0.14 * azar(i, 11), (azar(i, 12) - 0.5) * 0.7, 0.09]));
        });
        tl.escribir(reloj, `Día ${Math.floor(dias)}`);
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
    const vid = tl.guardar(vidrio()); vid.opacity = 0.25;
    tl.caja(15, 0.25, 1.9, tl.mat({ color: '#B98B5E', roughness: 0.8 }), 0, PISO - 0.15, 0);
    const CASOS = [
      { id: 'nada', t: 'Sin protección', q: 1 },
      { id: 'pintado', t: 'Pintado', q: 0, color: '#1D5FD6' },
      { id: 'aceite', t: 'Con aceite', q: 0.08, color: '#C9A227' },
      { id: 'zinc', t: 'Galvanizado\n(cubierto de zinc)', q: 0, color: '#C3CBD6' },
    ];
    const tubos = CASOS.map((d, i) => {
      const x = (i - 1.5) * 3.6;
      const g = tubo(tl, vid, x);
      const c = clavo(tl, g, 11 + i * 5); c.g.position.set(0, 1.75, 0); c.g.rotation.z = 0.14;
      if (d.color) { c.hierro.color.set(d.color); c.hierro.metalness = d.id === 'pintado' ? 0.05 : 0.6; c.hierro.roughness = d.id === 'aceite' ? 0.08 : 0.4; }
      const liq = tl.guardar(agua('#6FB4EC', 0.34));
      tl.cil(0.8, 3, liq, 0, 1.55, 0, g).renderOrder = 2;
      tl.cartel(d.t, d.id === 'zinc' ? 0.84 : 0.46, x, PISO - 0.95, 1);
      return { ...d, g, c, liq };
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
      caja: () => cajaDe(-7.6, PISO - 1.6, 7.6, 3.8, 1.2),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const dias = diasEn(e.t), f = Math.pow(dias / 10, 0.7);
        tubos.forEach((v) => {
          v.ox = +(v.q * f).toFixed(3);
          v.c.oxidar(v.ox);
          v.liq.color.set('#6FB4EC').lerp(new THREE.Color('#C9884A'), 0.75 * v.ox);
          if (v.id === 'zinc') v.c.hierro.color.set('#C3CBD6').lerp(new THREE.Color('#E6E8EA'), f);
        });
        tl.escribir(reloj, `Día ${Math.floor(dias)} · agua con sal`);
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
  const esc = conPartes(app, grupo, [['clavos', 'Los 3 clavos', tresClavos(app, fin)], ['proteger', 'Cómo protegerlo', proteger(app, fin)]], { titulo: 'Oxidación' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
