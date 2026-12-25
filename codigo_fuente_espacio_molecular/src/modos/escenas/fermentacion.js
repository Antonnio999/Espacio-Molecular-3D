// OA 17 · Fermentación: cuatro botellas con globo (experimento controlado), el pan que leuda y se hornea,
// y lo que pasa por dentro: C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂.
import * as THREE from 'three';
import { h, seccion, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, reordenar, nube, azar, PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { ecuacion } from './reac_datos.js';
import { envase, globoDeGoma, burbujas as burbujasDe, mesa, velo, cajita, juntar, enLiquido, copias } from '../../piezas.js';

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
    const XS = BOTELLAS.map((_, i) => -5.7 + i * 3.8), ALTO = 3.3, BOCA = 0.36;
    mesa(tl, { ancho: 15, fondo: 2.9, alto: 0.3, y: PISO, apoyos: XS.map((x) => [x, 0, 1.05]) });
    // las cuatro botellas parten iguales: el mismo líquido, las mismas levaduras y ninguna burbuja
    const VIVA = new THREE.Color('#A8793C'), MUERTA = new THREE.Color('#6E7480');
    let prediccion = null;
    const bot = BOTELLAS.map((b, i) => {
      const x = XS[i], { g } = envase(tl, { forma: 'botella', r: 1, alto: ALTO, x, y: PISO, contenido: { color: '#E6D3A4', nivel: 0.42, opacidad: 0.38 }, tapa: null, etiqueta: null });
      // levaduras: el agua hirviendo las mata, y eso se ve cuando el experimento ya partió
      const levadura = enLiquido(tl.mat({ color: '#A8793C', roughness: 0.9 }));
      nube(tl, 16, levadura, g).poner((k) => { const a = azar(k, 3) * 6.28, q = 0.8 * Math.sqrt(azar(k, 5)); return [Math.cos(a) * q, 0.2 + azar(k, 7) * 1.05, Math.sin(a) * q, 0.07]; });
      const burbujas = burbujasDe(tl, { n: 20, radio: 0.72, r: 0.065, semilla: 5 + i, padre: g });
      const globo = globoDeGoma(tl, BOCA, g); globo.g.position.y = ALTO;
      tl.cartel(b.t, 0.86, x, PISO - 1.05, 0.9);
      const marca = tl.cartel('Mi predicción', 0.48, x, PISO + 1.55, 1.3, { color: '#FFFFFF', fondo: '#1E6BFF', borde: '#1E6BFF' });
      marca.visible = false;
      clics.agregar(g, { nombre: 'Predecir: este globo se inflará más', punto: null, alClic: () => { prediccion = b.id; bot.forEach((q) => { q.marca.visible = q.id === prediccion; }); } });
      return { ...b, g, globo, burbujas, marca, levadura, rx: 0.34 };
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
    app.extra.vida = { parte: 'globo', radios: () => bot.map((b) => +b.rx.toFixed(2)), prediccion: () => prediccion, t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.6, PISO - 1.6, 7.6, 4.1, 1.2),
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
          b.rx = rx; b.globo.medir(rx, 0.3 + (rx * 1.18 - 0.3) * inflado);
          // CO₂: solo cuando la levadura ya está trabajando
          const activas = { tibia: 1, fria: 0.25, sin: 0.12, hirviendo: 0 }[b.id];
          b.burbujas.poner(t + i, 0.15, ALTO * 0.42, e.nuevo || e.t < 2.5 ? 0 : activas);
          if (b.id === 'hirviendo') b.levadura.color.copy(VIVA).lerp(MUERTA, enTramo(e.t, 2.5, 4));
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
    // el molde, cortado por delante para ver la masa
    tl.malla(tl.guardar(juntar([[cajita(6.6, 0.2, 2.6, 0.08), [-1.6, -2.3, 0]], [cajita(0.2, 1.5, 2.6, 0.08), [-4.95, -1.6, 0], [0, 0, 0.08]], [cajita(0.2, 1.5, 2.6, 0.08), [1.75, -1.6, 0], [0, 0, -0.08]], [cajita(6.6, 1.1, 0.16, 0.06), [-1.6, -1.8, -1.24]]])), metal);
    const masa = tl.mat({ color: '#F0DFB4', roughness: 0.85 });
    const bollo = new THREE.Group(); bollo.position.set(-1.6, -2.2, 0); tl.raiz.add(bollo);
    const domo = tl.malla(tl.guardar(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2)), masa, 0, 0, 0, bollo);
    const hoyo = tl.mat({ color: '#B59A68', roughness: 1 });
    const hoyos = Array.from({ length: 34 }, (_, i) => {
      const x = (azar(i) - 0.5) * 1.6, y = 0.1 + azar(i, 2) * 0.72 * Math.sqrt(Math.max(0, 1 - x * x));
      return { x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)), r: 0.03 + 0.05 * azar(i, 3) };
    });
    // cada hoyito es un hueco aplastado contra la corteza, no una bolita que sobresale
    const ARRIBA = new THREE.Vector3(0, 1, 0), giros = hoyos.map((q) => new THREE.Quaternion().setFromUnitVectors(ARRIBA, new THREE.Vector3(q.x, q.y, q.z).normalize()));
    const burbujas = copias(tl.guardar, new THREE.SphereGeometry(1, 14, 8), hoyo, hoyos.length, bollo);
    const gas = velo(tl, { x: -1.6, y: 0.2, z: 0.4, ancho: 3.6, alto: 2.4, r: 0.55, n: 18 });
    // las resistencias del horno: metal gris hasta que se enciende
    const calor = tl.mat({ color: '#6E7480', emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0, metalness: 0.4, roughness: 0.5 }), FRIO = new THREE.Color('#6E7480'), ROJO = new THREE.Color('#FF7A2F');
    tl.malla(tl.guardar(juntar([-0.9, -0.3, 0.3, 0.9].map((z) => [new THREE.CylinderGeometry(0.08, 0.08, 6.4, 12), [-1.6, -2.72, z], [0, 0, Math.PI / 2]]))), calor);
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
        burbujas.poner((i) => (azar(i, 5) > 0.15 + leuda ? null : [hoyos[i].x, hoyos[i].y, hoyos[i].z, hoyos[i].r * (0.4 + 0.7 * leuda)]), 0.16, (i) => giros[i]);
        const encendido = enTramo(e.t, 6.4, 7) * (e.fin ? 0.4 : 1); calor.emissiveIntensity = 0.9 * encendido; calor.color.copy(FRIO).lerp(ROJO, encendido);
        const sube = e.t > 6.8;
        gas.vivir(t, sube ? 1 : 0, { y: -2.3 + s });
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
    const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: 'Fermentar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' }), relato = relatoEnlaces(fin);
    zona.append(
      texto('La levadura usa la <b>glucosa</b> para obtener energía cuando no hay oxígeno suficiente.'),
      h('div', { 'data-dock': '' }, rep), estado,
      h('div', { class: 'leyenda' },
        h('div', { class: 'ley' }, 'Carbono', h('b', {}, '6 = 6')),
        h('div', { class: 'ley' }, 'Hidrógeno', h('b', {}, '12 = 12')),
        h('div', { class: 'ley' }, 'Oxígeno', h('b', {}, '6 = 6'))),
      texto('Átomos antes y después: los mismos. El gas del globo es ese CO₂.', 'suave'));
    relato.partir('Apriete <b>Fermentar</b> y siga los átomos de la glucosa.');
    let listo = false;
    app.extra.vida = { parte: 'dentro', t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-7.6, -3.4, 7.6, 3.6, 1),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const k = e.total ? e.t / e.total : 0;
        relato.seguir(e);
        reac.poner(k);
        antes.visible = k < 0.3; despues.visible = k > 0.86; flecha.visible = k < 0.3 || k > 0.86;
        ponerTexto(estado, e.fin ? 'Salieron 2 moléculas de etanol y 2 de dióxido de carbono.' : e.nuevo ? 'Antes: una molécula de glucosa.' : PASOS_ENLACES[e.paso].frase.replace(/<[^>]+>/g, ''));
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
