// OA 17 · Fermentación: cuatro botellas con globo (experimento controlado), el pan que leuda y se hornea,
// y lo que pasa por dentro: C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂.
import * as THREE from 'three';
import { h, seccion, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, reordenar, nube, azar } from './reac_comun.js';
import { ecuacion } from './reac_datos.js';
import { vidrio, agua } from './util.js';

const BOTELLAS = [
  { id: 'tibia', t: 'Agua tibia (37 °C)\n+ levadura + azúcar', tope: 1.15, ritmo: 1 },
  { id: 'fria', t: 'Agua fría (5 °C)\n+ levadura + azúcar', tope: 0.5, ritmo: 1.6 },
  { id: 'hirviendo', t: 'Agua hirviendo\n+ levadura + azúcar', tope: 0, ritmo: 1 },
  { id: 'sin', t: 'Agua tibia + levadura\nsin azúcar', tope: 0.34, ritmo: 1 },
];

function globos(app, fin) {
  return (tl, zona) => {
    const PISO = -2.6;
    const clics = crearClickeables(app);
    const vid = tl.guardar(vidrio()); vid.opacity = 0.3;
    const perfil = [[0.01, 0], [0.95, 0], [1, 0.15], [1, 1.9], [0.85, 2.3], [0.34, 2.75], [0.3, 3.3]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = tl.guardar(new THREE.LatheGeometry(perfil, 36));
    const goma = tl.mat({ color: '#E5484D', roughness: 0.35, transparent: true, opacity: 0.86 });
    const punto = tl.mat({ color: '#B98B4E', roughness: 0.9 }), muerta = tl.mat({ color: '#6E7480', roughness: 0.9 });
    let prediccion = null;
    const bot = BOTELLAS.map((b, i) => {
      const x = -5.7 + i * 3.8;
      const g = new THREE.Group(); g.position.set(x, PISO, 0); tl.raiz.add(g);
      const liq = tl.guardar(agua(b.id === 'sin' ? '#A9CFE8' : '#E3C27A', 0.55));
      tl.cil(0.96, 1.3, liq, 0, 0.68, 0, g).renderOrder = 2;
      const cuerpo = tl.malla(geo, vid, 0, 0, 0, g); cuerpo.renderOrder = 3;
      // levaduras (grises las que el agua hirviendo mató)
      for (let k = 0; k < 14; k++) tl.bola(0.07, b.id === 'hirviendo' ? muerta : punto, (azar(k, i) - 0.5) * 1.5, 0.15 + azar(k, i + 7) * 1.05, (azar(k, i + 13) - 0.5) * 1.2, g);
      const burbujas = nube(tl, 16, tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.85 }), g);
      const globo = tl.bola(1, goma, 0, 3.4, 0, g); globo.scale.set(0.34, 0.14, 0.34);
      tl.cartel(b.t, 0.86, x, PISO - 0.75, 0.9);
      const marca = tl.cartel('Mi predicción', 0.48, x, PISO + 1.55, 1.3, { color: '#FFFFFF', fondo: '#1E6BFF', borde: '#1E6BFF' });
      marca.visible = false;
      clics.agregar(g, { nombre: 'Predecir: este globo se inflará más', punto: null, alClic: () => { prediccion = b.id; bot.forEach((q) => { q.marca.visible = q.id === prediccion; }); } });
      return { ...b, g, globo, burbujas, marca };
    });
    const reloj = tl.cartel('Tiempo: 0 minutos', 0.46, 0, 3.75, 0);
    const rep = reproductor({ pasos: [{ t: 'Tapar con el globo', dur: 2.5 }, { t: 'A los 30 minutos', dur: 3.5 }, { t: 'A la hora', dur: 3.5 }], accion: { texto: 'Esperar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('La <b>levadura</b> es un hongo de una sola célula. Cuatro botellas iguales: solo cambia una cosa en cada una.'),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('Antes de partir, <b>toque la botella</b> cuyo globo cree que se inflará más. El tiempo va acelerado y los tamaños son ilustrativos.', 'suave'));
    fin.decir('Prediga: toque la botella cuyo globo se inflará más. Luego apriete <b>Esperar</b>.');
    let t = 0, listo = false;
    app.extra.vida = { parte: 'globo', radios: () => bot.map((b) => +b.globo.scale.x.toFixed(2)), prediccion: () => prediccion, t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.6, PISO - 1.35, 7.6, 4.1, 1.2),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const min = 60 * enTramo(e.t, 2.5, e.total);
        bot.forEach((b, i) => {
          const q = Math.pow(min / 60, b.ritmo);
          const r = 0.34 + Math.max(0, b.tope - 0.34) * q;
          const inflado = b.tope > 0.34 ? q : 0;
          const rx = b.id === 'sin' ? 0.34 : r;
          b.globo.scale.set(rx, 0.14 + (rx * 1.18 - 0.14) * inflado, rx);
          b.globo.position.y = 3.3 + b.globo.scale.y * 0.85;
          const activas = b.id === 'tibia' ? 16 : b.id === 'fria' ? 4 : b.id === 'sin' ? 2 : 0;
          b.burbujas.poner((k) => {
            if (e.nuevo || k >= activas || e.t < 2.5) return null;
            const f = (t * (0.35 + 0.4 * azar(k, i)) + azar(k)) % 1;
            return [(azar(k, i + 2) - 0.5) * 1.4, 0.15 + 1.2 * f, (azar(k, i + 3) - 0.5), 0.05 + 0.06 * f];
          });
        });
        tl.escribir(reloj, `Tiempo: ${Math.round(min)} minutos`);
        ponerTexto(estado, e.fin
          ? `El globo de agua tibia con azúcar fue el que más se infló.${prediccion ? (prediccion === 'tibia' ? ' ¡Su predicción fue correcta!' : ' Su predicción era otra: ¿qué le faltaba a esa botella?') : ''}`
          : e.nuevo ? 'Los cuatro globos parten desinflados.' : 'La levadura consume azúcar y libera un gas.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('globo'); }
        if (!e.fin) listo = false;
        clics.actualizar(dt, ahora);
      },
      salir() { clics.limpiar(); },
    };
  };
}

function pan(app, fin) {
  return (tl, zona) => {
    const metal = tl.mat({ color: '#8A93A3', metalness: 0.6, roughness: 0.4 });
    tl.caja(6.6, 0.2, 2.6, metal, -1.6, -2.3, 0);
    tl.caja(0.2, 1.5, 2.6, metal, -4.9, -1.55, 0); tl.caja(0.2, 1.5, 2.6, metal, 1.7, -1.55, 0);
    const masa = tl.mat({ color: '#F0DFB4', roughness: 0.85 });
    const bollo = new THREE.Group(); bollo.position.set(-1.6, -2.2, 0); tl.raiz.add(bollo);
    const domo = tl.malla(tl.guardar(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)), masa, 0, 0, 0, bollo);
    const hoyo = tl.mat({ color: '#B59A68', roughness: 1 });
    const hoyos = Array.from({ length: 34 }, (_, i) => {
      const x = (azar(i) - 0.5) * 1.6, y = 0.1 + azar(i, 2) * 0.72 * Math.sqrt(Math.max(0, 1 - x * x));
      return { x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 0.01, r: 0.03 + 0.05 * azar(i, 3) };
    });
    const burbujas = nube(tl, hoyos.length, hoyo, bollo);
    const gas = nube(tl, 30, tl.mat({ color: '#9FD3F5', transparent: true, opacity: 0.75, depthWrite: false }));
    // horno: se ilumina al hornear
    const calor = tl.mat({ color: '#FF7A2F', emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0, transparent: true, opacity: 0 });
    tl.caja(6.6, 0.2, 2.2, calor, -1.6, -2.75, 0);
    const fase = tl.cartel('Masa recién amasada', 0.46, -1.6, 2.7, 0);
    const sale = tl.cartel('Salen CO₂ y alcohol (se evaporan)', 0.42, 4.6, 1.7, 0.5);
    tl.cartel('Harina + agua + levadura', 0.42, 4.6, -1.9, 0.5);
    const rep = reproductor({ pasos: [{ t: 'Amasar', dur: 2.5 }, { t: 'Leudar 1 hora', dur: 4 }, { t: 'Hornear', dur: 4 }], accion: { texto: 'Hacer pan', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('En la masa, la levadura <b>fermenta</b> azúcares de la harina. El gas queda atrapado y el pan crece.'),
      h('div', { 'data-dock': '' }, rep), estado,
      lista(['La misma fermentación se usa para hacer yogur, queso, chucrut y bebidas como la chicha (con otros microorganismos en algunos casos).', 'El alcohol que se forma en la masa se evapora en el horno.']));
    fin.decir('Apriete <b>Hacer pan</b> y mire el corte de la masa.');
    let t = 0, listo = false;
    app.extra.vida = { parte: 'pan', alto: () => +bollo.scale.y.toFixed(2), t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-5.3, -3, 7.4, 3.2, 1.4),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const leuda = enTramo(e.t, 2.5, 6.5), horno = enTramo(e.t, 6.5, 8.5);
        const s = 1.9 + 1.0 * leuda + 0.15 * horno;
        bollo.scale.set(s * 1.05, s, 1.15);
        masa.color.set('#F0DFB4').lerp(new THREE.Color('#C27A2C'), horno);
        hoyo.color.set('#B59A68').lerp(new THREE.Color('#7A4A17'), horno);
        burbujas.poner((i) => (azar(i, 5) > 0.15 + leuda ? null : [hoyos[i].x, hoyos[i].y, hoyos[i].z, hoyos[i].r * (0.4 + 0.8 * leuda)]));
        calor.opacity = 0.9 * enTramo(e.t, 6.4, 7); calor.emissiveIntensity = calor.opacity;
        const sube = e.t > 6.8;
        gas.poner((i) => {
          if (!sube) return null;
          const f = (t * 0.3 + azar(i)) % 1;
          return [-1.6 + (azar(i, 2) - 0.5) * (3.5 + f), -2.2 + s + 2.2 * f, (azar(i, 3) - 0.5) * 1.5, 0.08 + 0.13 * f];
        });
        sale.visible = sube;
        tl.escribir(fase, e.nuevo ? 'Masa recién amasada' : e.t < 2.5 ? 'Se amasa' : e.t < 6.5 ? 'Leudando: la masa crece' : e.fin ? 'Pan cocido: los hoyitos quedaron' : 'En el horno');
        ponerTexto(estado, e.fin ? 'El calor detiene la levadura, el alcohol se evapora y quedan los huecos que dejó el gas.' : 'El gas que se forma infla la masa como si fuera muchos globos chiquitos.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('pan'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

function dentro(app, fin) {
  return (tl, zona) => {
    const reac = reordenar(tl.raiz, 'fermentacion', { r: [[-4.6, 0]], p: [[2.1, 1.25], [2.1, -1.55], [5.8, 1.25], [5.8, -1.55]] }, 0.85);
    const antes = tl.cartel('1 glucosa (C₆H₁₂O₆)', 0.46, -4.6, -3, 0.5);
    const flecha = tl.cartel('levadura →', 0.46, -1, 0, 0);
    const despues = tl.cartel('2 etanol (C₂H₅OH) + 2 CO₂', 0.46, 3.9, -3, 0.5);
    tl.cartel(ecuacion('fermentacion'), 0.56, 0, 3.2, 0);
    const rep = reproductor({ pasos: [{ t: 'Se rompen enlaces', dur: 2.5 }, { t: 'Los átomos se reordenan', dur: 3.5 }, { t: 'Se forman enlaces nuevos', dur: 2.5 }], accion: { texto: 'Fermentar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('La levadura usa la <b>glucosa</b> para obtener energía cuando no hay oxígeno suficiente.'),
      h('div', { 'data-dock': '' }, rep), estado,
      h('div', { class: 'leyenda' },
        h('div', { class: 'ley' }, 'Carbono', h('b', {}, '6 = 6')),
        h('div', { class: 'ley' }, 'Hidrógeno', h('b', {}, '12 = 12')),
        h('div', { class: 'ley' }, 'Oxígeno', h('b', {}, '6 = 6'))),
      texto('Átomos antes y después: los mismos. El gas del globo es ese CO₂.', 'suave'));
    fin.decir('Apriete <b>Fermentar</b> y siga los átomos de la glucosa.');
    let listo = false;
    app.extra.vida = { parte: 'dentro', t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.6, -3.4, 7.6, 3.6, 1),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const k = e.total ? e.t / e.total : 0;
        reac.poner(k);
        antes.visible = k < 0.3; despues.visible = k > 0.86; flecha.visible = k < 0.3 || k > 0.86;
        ponerTexto(estado, e.fin ? 'Salieron 2 moléculas de etanol y 2 de dióxido de carbono.' : e.nuevo ? 'Antes: una molécula de glucosa.' : 'Ningún átomo aparece ni desaparece.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('atomos'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

export function escenaFermentacion(app, grupo) {
  app.limitarGiro(v3(0, 0.14, 1), 65); // son vistas con carteles: por detrás no se entienden
  const fin = cierre(app, 'cotidianas/fermentacion', [
    { id: 'globo', q: '¿Por qué no se infló el globo de la botella con agua hirviendo?', op: ['El calor mató a las levaduras', 'El azúcar se evaporó', 'El agua hirviendo no tiene oxígeno'], ok: 0,
      si: 'Sin levaduras vivas no hay fermentación. El gas de los otros globos es CO₂.', no: 'Mire las levaduras de esa botella: ¿qué les pasó?' },
    { id: 'pan', q: '¿Por qué el pan queda con hoyitos?', op: ['Por el gas CO₂ que quedó atrapado en la masa', 'Porque el horno hace agujeros', 'Porque la harina se disuelve'], ok: 0,
      si: 'El CO₂ de la fermentación infla la masa; al hornear, la forma queda fija.', no: 'Piense en qué infló los globos.' },
    { id: 'atomos', q: '¿Qué pasó con los átomos de la glucosa?', op: ['Se reordenaron en etanol y CO₂', 'Algunos desaparecieron en forma de energía', 'La levadura se los comió todos'], ok: 0,
      si: 'Hay 6 C, 12 H y 6 O antes y después: la materia se conserva.', no: 'Cuente los átomos en el panel.' },
  ]);
  const esc = conPartes(app, grupo, [['globo', 'El globo', globos(app, fin)], ['pan', 'El pan', pan(app, fin)], ['dentro', 'Por dentro', dentro(app, fin)]], { titulo: 'Fermentación' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
