// Laboratorio: metales, no metales y metaloides. Se prueban brillo, conductividad eléctrica y térmica, y maleabilidad.
import * as THREE from 'three';
import { h, seccion, aviso, segmentado, controlesPantalla, botonAccion, franja, ponerRelato, instruccion } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, rnd, crearClickeables } from '../comun.js';
import { definirHitos, hito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { suave, texturaSuave } from './util.js';

// elec y term de 0 a 1; mal: true si se deforma sin romperse
const MUESTRAS = {
  Cu: { n: 'Cobre', tipo: 'metal', color: '#C8754A', metal: 0.95, rug: 0.25, brillo: 'Sí, rojizo', elec: 1, term: 1, mal: true, nota: 'Por su gran conductividad se usa en cables eléctricos. Chile es el mayor productor de cobre del mundo.' },
  Al: { n: 'Aluminio', tipo: 'metal', color: '#D9DDE2', metal: 0.95, rug: 0.22, brillo: 'Sí, plateado', elec: 0.85, term: 0.85, mal: true, nota: 'Liviano y maleable: se lamina para hacer papel de aluminio y latas.' },
  Fe: { n: 'Hierro', tipo: 'metal', color: '#8F969E', metal: 0.9, rug: 0.38, brillo: 'Sí, gris', elec: 0.6, term: 0.55, mal: true, nota: 'Mezclado con carbono forma el acero de construcciones, herramientas y autos.' },
  Au: { n: 'Oro', tipo: 'metal', color: '#E8B53A', metal: 1, rug: 0.18, brillo: 'Sí, dorado', elec: 0.9, term: 0.95, mal: true, nota: 'Es el metal más maleable: con 1 gramo se puede hacer una lámina de casi 1 m².' },
  S: { n: 'Azufre', tipo: 'nometal', color: '#E6CF3A', metal: 0, rug: 0.9, brillo: 'No, opaco', elec: 0, term: 0.05, mal: false, nota: 'Sólido amarillo y quebradizo. Se usa para fabricar ácido sulfúrico, que se ocupa en la minería del cobre.' },
  C: { n: 'Carbono (grafito)', tipo: 'nometal', color: '#45484E', metal: 0.25, rug: 0.45, brillo: 'Un poco, gris', elec: 0.55, term: 0.45, mal: false, nota: 'Es una excepción: aunque es un no metal, el grafito conduce la electricidad. Es la “mina” de los lápices.' },
  Si: { n: 'Silicio', tipo: 'metaloide', color: '#6E7A93', metal: 0.6, rug: 0.22, brillo: 'Sí, gris azulado', elec: 0.25, term: 0.4, mal: false, nota: 'Es un semiconductor: conduce a medias. Con él se fabrican los chips de los computadores y las celdas solares.' },
  I: { n: 'Yodo', tipo: 'nometal', color: '#4B3F5E', metal: 0.35, rug: 0.35, brillo: 'Un poco, gris violeta', elec: 0, term: 0.03, mal: false, nota: 'Forma cristales oscuros que se quiebran con facilidad. Disuelto en alcohol se usa como desinfectante.' },
};
const PRUEBAS = [['brillo', 'Brillo'], ['elec', 'Electr.'], ['term', 'Calor'], ['mal', 'Golpe']];
const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// botones de las 4 pruebas: ícono, nombre corto y qué hace
const BOTONES = {
  brillo: { t: 'Brillo', ayuda: 'Alumbrar la muestra y mirar su brillo', icono: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>') },
  elec: { t: 'Electricidad', ayuda: 'Probar si conduce la electricidad', icono: ic('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>') },
  term: { t: 'Calor', ayuda: 'Calentar un extremo', icono: ic('<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.4-5 .1 2 1 3 2.1 3C12 12 10 8 12 3z"/>') },
  mal: { t: 'Golpe', ayuda: 'Golpear con el martillo', icono: ic('<path d="M14 5l5 5-3 3-5-5z"/><path d="M12.5 9.5 4 18l2 2 8.5-8.5"/>') },
};
// "Prediga y pruebe": qué se pregunta antes de cada prueba y cuál es la respuesta correcta de cada muestra
const PREGUNTAS = {
  brillo: { q: '¿Cuánto brillará?', op: ['Mucho', 'Poco', 'Nada'], ok: (d) => (d.metal > 0.5 ? 0 : d.metal > 0.2 ? 1 : 2) },
  elec: { q: '¿Se encenderá la ampolleta?', op: ['Sí, fuerte', 'Débil', 'No'], ok: (d) => (d.elec >= 0.5 ? 0 : d.elec >= 0.15 ? 1 : 2) },
  term: { q: '¿Cómo avanzará el calor?', op: ['Rápido', 'Lento', 'Casi nada'], ok: (d) => (d.term >= 0.5 ? 0 : d.term >= 0.2 ? 1 : 2) },
  mal: { q: '¿Qué pasará con el golpe?', op: ['Se aplana', 'Se quiebra'], ok: (d) => (d.mal ? 0 : 1) },
};
const CLASES = ['metal', 'nometal', 'metaloide'];
const PROGRESO = 'tabla/propiedades';
const TIPO = { metal: 'Metal', nometal: 'No metal', metaloide: 'Metaloide' };
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const NSEG = 14;
const DUR = 3; // segundos que dura cada prueba (brillo, electricidad y golpe)

export function escenaMetales(app, grupo) {
  // Fase 10B · activa = la prueba elegida: sigue al cambiar de muestra y vive en la memoria de la sesión (metales/prueba); prueba = la que corre ahora
  const claveSesion = 'metales/prueba', sesion = app.sesion;
  const st = { sel: 'Cu', activa: sesion ? sesion.leer(claveSesion, null) : null, prueba: null, k: 0, t: 0, modo: 'explorar', pausa: false, res: null, clase: {}, preds: {}, ok: 0, total: 0, listo: false };
  // st.escrito: lo que se vio en la última prueba de cada muestra, que queda escrito sobre ella hasta la prueba siguiente
  const limpiarResultados = () => { st.res = {}; st.escrito = {}; Object.keys(MUESTRAS).forEach(s => { st.res[s] = {}; }); st.clase = {}; st.preds = {}; st.vistas = {}; st.ok = st.total = 0; };
  limpiarResultados();
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const geoBarra = new THREE.BoxGeometry(1, 1, 1); des.push(geoBarra);
  const mats = {}; Object.entries(MUESTRAS).forEach(([s, d]) => { mats[s] = mat({ color: d.color, metalness: d.metal, roughness: d.rug }); });

  // mesa y bandeja de muestras
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(17, 0.35, 7.5), mat({ color: '#D9C2A0', roughness: 0.7 })); des.push(mesa.geometry); mesa.position.set(0, -2.2, 0); raiz.add(mesa);
  const bandeja = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.12, 1.9), mat({ color: '#FFFFFF', roughness: 0.5 })); des.push(bandeja.geometry); bandeja.position.set(0, -1.96, -2.6); raiz.add(bandeja);
  // las 8 muestras se eligen directamente sobre la mesa
  const clics = crearClickeables(app);
  const matInv = new THREE.MeshBasicMaterial({ visible: false }); des.push(matInv);
  const marca = new THREE.Mesh(geoBarra, mat({ color: '#1E6BFF', emissive: new THREE.Color('#1E6BFF'), emissiveIntensity: 0.45 })); marca.scale.set(1.65, 0.06, 1.3); raiz.add(marca);
  const enBandeja = {};
  Object.keys(MUESTRAS).forEach((s, i) => {
    const d = MUESTRAS[s];
    const g = new THREE.Group(); g.position.set(-6.65 + i * 1.9, -1.64, -2.6); raiz.add(g);
    // en la bandeja se usa un material menos espejado para que se reconozca el color de cada muestra
    const b = new THREE.Mesh(geoBarra, mat({ color: d.color, metalness: d.metal * 0.5, roughness: Math.max(0.35, d.rug) })); b.scale.set(1.3, 0.5, 0.65); g.add(b);
    const zona = new THREE.Mesh(geoBarra, matInv); zona.scale.set(1.8, 2, 1.5); zona.position.y = 0.6; g.add(zona);
    const t = letrero(s, 0.55); t.position.set(0, 0.85, 0); g.add(t);
    clics.agregar(g, { nombre: `Probar: ${d.n}`, alClic: () => elegir(s), punto: [0, 1.5, 0], tam: 0.42 });
    enBandeja[s] = g;
  });

  // la muestra que se prueba (barra dividida en segmentos para ver el calor avanzar)
  const prueba = new THREE.Group(); prueba.position.set(0, -0.9, 0.8); raiz.add(prueba);
  [-0.9, 1.2].forEach(x => { const sop = new THREE.Mesh(geoBarra, mat({ color: '#7D8796', metalness: 0.4, roughness: 0.5 })); sop.scale.set(0.35, 0.92, 0.5); sop.position.set(x, -1.57, 0.8); raiz.add(sop); });
  const L = 4.2;
  const segs = [];
  for (let i = 0; i < NSEG; i++) { const m = new THREE.Mesh(geoBarra, mat({ color: '#FFFFFF' })); m.scale.set(L / NSEG + 0.002, 0.42, 0.62); m.position.x = -L / 2 + (i + 0.5) * L / NSEG; prueba.add(m); segs.push(m); }
  const trozos = [];
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(geoBarra, mat({ color: '#FFFFFF' })); m.visible = false; prueba.add(m); trozos.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3() }); }
  const etqMuestra = letrero('', 0.55); etqMuestra.position.set(0, -1.75, 2.9); raiz.add(etqMuestra);
  const etqRes = letrero('', 0.6); etqRes.position.set(0, -0.12, 0.8); etqRes.visible = false; raiz.add(etqRes); // justo sobre la muestra

  // equipo: brillo (linterna)
  const eqBrillo = new THREE.Group(); raiz.add(eqBrillo);
  const linterna = new THREE.Mesh(GEO.cil, mat({ color: '#2B3445', metalness: 0.4, roughness: 0.4 })); linterna.scale.set(0.35, 1.4, 0.35); linterna.position.set(-3.2, 1.8, 2.4); linterna.lookAt(new THREE.Vector3(0, -0.7, 0.8)); linterna.rotateX(Math.PI / 2); eqBrillo.add(linterna);
  const haz = new THREE.Mesh(GEO.cono, new THREE.MeshBasicMaterial({ color: '#FFF6C8', transparent: true, opacity: 0.22, depthWrite: false })); des.push(haz.material);
  eqBrillo.add(haz);
  { const a = new THREE.Vector3(-3.2, 1.8, 2.4), b = new THREE.Vector3(0, -0.6, 0.8); haz.position.copy(a).lerp(b, 0.5); haz.scale.set(1.1, a.distanceTo(b), 1.1); haz.lookAt(a); haz.rotateX(-Math.PI / 2); }
  const destello = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFFFFF', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); des.push(destello.material);
  destello.position.set(0.3, -0.6, 1.15); eqBrillo.add(destello);
  const luzSpot = new THREE.SpotLight('#FFF1C9', 0, 14, 0.5, 0.4); luzSpot.position.set(-3.2, 1.8, 2.4); luzSpot.target.position.set(0, -0.9, 0.8); eqBrillo.add(luzSpot, luzSpot.target);

  // equipo: electricidad (pila, cables y ampolleta)
  const eqElec = new THREE.Group(); raiz.add(eqElec);
  const pila = new THREE.Mesh(GEO.cil, mat({ color: '#1F7A3A', roughness: 0.5 })); pila.scale.set(0.55, 1.6, 0.55); pila.position.set(-4.2, -1.2, 0.8); eqElec.add(pila);
  const tapaP = new THREE.Mesh(GEO.cil, mat({ color: '#C9CED6', metalness: 0.8, roughness: 0.3 })); tapaP.scale.set(0.2, 0.2, 0.2); tapaP.position.set(-4.2, -0.3, 0.8); eqElec.add(tapaP);
  const etPila = letrero('Pila', 0.45); etPila.position.set(-5.3, -0.6, 0.8); eqElec.add(etPila);
  const bulbo = new THREE.Mesh(GEO.esfera, mat({ color: '#FFFBEA', transparent: true, opacity: 0.55, emissive: new THREE.Color('#FFD34D'), emissiveIntensity: 0, roughness: 0.1 })); bulbo.scale.setScalar(0.62); bulbo.position.set(0, 2.15, 0.8); eqElec.add(bulbo);
  const rosca = new THREE.Mesh(GEO.cil, mat({ color: '#A8AFBA', metalness: 0.8, roughness: 0.3 })); rosca.scale.set(0.3, 0.45, 0.3); rosca.position.set(0, 1.45, 0.8); eqElec.add(rosca);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFD34D', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); des.push(halo.material);
  halo.scale.setScalar(3.4); halo.position.copy(bulbo.position); eqElec.add(halo);
  const luzB = new THREE.PointLight('#FFD34D', 0, 9); luzB.position.copy(bulbo.position); eqElec.add(luzB);
  const matCable = matColor('#C8323C');
  const ruta = [new THREE.Vector3(-4.2, -0.3, 0.8), new THREE.Vector3(-4.2, 1.25, 0.8), new THREE.Vector3(-0.2, 1.25, 0.8), new THREE.Vector3(0.2, 1.25, 0.8), new THREE.Vector3(3.3, 1.25, 0.8), new THREE.Vector3(3.3, -0.9, 0.8), new THREE.Vector3(2.15, -0.9, 0.8)];
  const ruta2 = [new THREE.Vector3(-2.15, -0.9, 0.8), new THREE.Vector3(-3.4, -0.9, 0.8), new THREE.Vector3(-3.4, -1.95, 0.8), new THREE.Vector3(-4.2, -1.95, 0.8)];
  [ruta, ruta2].forEach(r => { for (let i = 0; i < r.length - 1; i++) { if (r === ruta && i === 2) continue; const c = new THREE.Mesh(GEO.cil, matCable); ponerCilindro(c, r[i], r[i + 1], 0.05); eqElec.add(c); } });
  const pinzas = [-2.15, 2.15].map(x => { const p = new THREE.Mesh(GEO.esferaB, mat({ color: '#2B3445', metalness: 0.5, roughness: 0.4 })); p.scale.set(0.22, 0.3, 0.4); p.position.set(x, -0.9, 0.8); eqElec.add(p); return p; });
  const geoE = new THREE.SphereGeometry(1, 8, 6); des.push(geoE);
  const instE = new THREE.InstancedMesh(geoE, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.8 }), 40); eqElec.add(instE);
  const largoRuta = []; let acum = 0;
  const tramo = [...ruta, ...ruta2].map((p, i, a) => { if (i) acum += p.distanceTo(a[i - 1]); largoRuta.push(acum); return p; });
  function puntoRuta(u) {
    const d = u * acum; let i = 1; while (i < tramo.length - 1 && largoRuta[i] < d) i++;
    const k = (d - largoRuta[i - 1]) / ((largoRuta[i] - largoRuta[i - 1]) || 1);
    return tramo[i - 1].clone().lerp(tramo[i], k);
  }

  // equipo: calor (mechero y gota de cera)
  const eqTerm = new THREE.Group(); raiz.add(eqTerm);
  const mechero = new THREE.Mesh(GEO.cil, mat({ color: '#5B667A', metalness: 0.6, roughness: 0.4 })); mechero.scale.set(0.3, 0.3, 0.3); mechero.position.set(-1.85, -1.88, 0.8); eqTerm.add(mechero);
  const llama = new THREE.Mesh(GEO.cono, mat({ color: '#FF8A1F', emissive: new THREE.Color('#FF8A1F'), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })); llama.scale.set(0.26, 0.75, 0.26); llama.position.set(-1.85, -1.36, 0.8);
  eqTerm.add(llama);
  const cera = new THREE.Mesh(GEO.esfera, mat({ color: '#F5EBD0', roughness: 0.6 })); cera.scale.set(0.3, 0.22, 0.3); eqTerm.add(cera);
  const etqTerm = letrero('Gota de cera', 0.4); eqTerm.add(etqTerm);
  const reloj = letrero('', 0.5); reloj.position.set(-4.6, 1.4, 0.8); eqTerm.add(reloj);

  // equipo: martillo
  const eqMal = new THREE.Group(); raiz.add(eqMal);
  const martillo = new THREE.Group(); eqMal.add(martillo);
  const cabeza = new THREE.Mesh(geoBarra, mat({ color: '#4A5260', metalness: 0.7, roughness: 0.35 })); cabeza.scale.set(0.7, 0.7, 1.5); martillo.add(cabeza);
  const mango = new THREE.Mesh(GEO.cil, mat({ color: '#9A6A3E', roughness: 0.7 })); mango.scale.set(0.15, 3.4, 0.15); mango.position.set(1.8, 0, 0); mango.rotation.z = Math.PI / 2; martillo.add(mango);
  martillo.position.set(0, 2.2, 0.8);

  // panel
  const tablaRes = h('tbody');
  const notaEl = h('div');
  const marcador = h('p', { class: 'progreso', hidden: true });
  app.panel.append(
    texto('Los elementos se clasifican en <b>metales</b>, <b>no metales</b> y <b>metaloides</b> según sus propiedades. Toque una muestra de la mesa y póngala a prueba.'),
    marcador, notaEl,
    seccion('Resultados', h('div', { class: 'tabla-env' }, h('table', { class: 'tablita compacta' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), ...PRUEBAS.map(([, n]) => h('th', {}, n)), h('th', {}, 'Tipo'))), tablaRes))),
    seccion('Resumen', lista([
      '<b>Metales</b>: brillo metálico, buenos conductores del calor y la electricidad, dúctiles (forman hilos) y maleables (forman láminas).',
      '<b>No metales</b>: sin brillo metálico (el grafito y el yodo brillan un poco), malos conductores y frágiles en estado sólido. (El grafito es una excepción: conduce la electricidad.)',
      '<b>Metaloides</b>: tienen propiedades intermedias. Son semiconductores, como el silicio.',
    ])),
  );

  // barra: solo las 4 pruebas; en “Prediga y pruebe”, además la pregunta
  const botones = {};
  PRUEBAS.forEach(([k]) => { const b = BOTONES[k]; botones[k] = botonAccion({ icono: b.icono, texto: b.t, titulo: b.ayuda, alPresionar: () => pulsar(k) }); });
  const preg = franja(); preg.hidden = true;
  controlesPantalla(app, ...Object.values(botones));
  ponerRelato(preg);
  const selector = segmentado([['explorar', 'Explorar'], ['predecir', 'Prediga y pruebe']], st.modo, (v) => cambiarModo(v), 'selector-grande');
  app.centro.append(h('div', { class: 'fila-centro', 'data-reserva': true }, selector));
  const ins = instruccion(app, 'Toque una <b>muestra</b> de la mesa y luego una de las 4 pruebas.');

  const tieneTodas = (s) => PRUEBAS.every(([k]) => st.res[s][k]);
  const predecir = () => st.modo === 'predecir';
  function pintarTabla() {
    tablaRes.innerHTML = '';
    Object.entries(MUESTRAS).forEach(([s, d]) => {
      const r = st.res[s];
      // en modo docente, el ✓/✗ y el tipo esperan a “Mostrar respuesta”
      const vista = (k) => !respuestaOculta(app) || st.vistas[`${s}-${k}`];
      const completo = tieneTodas(s) && (!predecir() || (st.clase[s] != null && vista('tipo')));
      const celda = (k) => {
        if (!r[k]) return '·';
        if (k === 'brillo') return d.brillo.split(',')[0];
        if (k === 'mal') return d.mal ? 'Se aplana' : 'Se quiebra';
        const v = d[k]; return v >= 0.5 ? 'Conduce' : v >= 0.15 ? 'A medias' : 'No conduce';
      };
      const marcaPred = (k) => { const p = st.preds[`${s}-${k}`]; return !predecir() || p == null || !r[k] || !vista(k) ? '' : p ? ' ✓' : ' ✗'; };
      tablaRes.append(h('tr', { class: (completo ? 'ok' : '') + (s === st.sel ? ' sel' : '') }, h('td', { html: `<b>${s}</b>` }), ...PRUEBAS.map(([k]) => h('td', {}, celda(k) + marcaPred(k))), h('td', {}, completo ? TIPO[d.tipo] : '¿?')));
    });
    marcador.hidden = !predecir();
    marcador.innerHTML = respuestaOculta(app) ? `Predicciones anotadas: <b>${st.total}</b>` : `Predicciones acertadas: <b>${st.ok} de ${st.total}</b>`;
  }

  function estadoBotones() {
    PRUEBAS.forEach(([k]) => { const b = botones[k]; b.estado(st.prueba === k && !st.listo ? (st.pausa ? 'pausado' : 'corriendo') : st.res[st.sel][k] ? 'hecho' : 'listo'); if (st.prueba !== k) b.avance(0); });
  }

  function colocar(s) {
    const d = MUESTRAS[s];
    segs.forEach(m => { m.material.color.set(d.color); m.material.metalness = d.metal; m.material.roughness = d.rug; m.material.emissive.set('#000000'); m.visible = true; });
    prueba.scale.set(1, 1, 1);
    trozos.forEach(t => { t.m.visible = false; t.m.material.color.set(d.color); t.m.material.metalness = d.metal; t.m.material.roughness = d.rug; });
    marca.position.set(enBandeja[s].position.x, -1.9, -2.6);
    cambiarTexto(etqMuestra, `${d.n} (${s})`, OPT);
  }
  // el resultado escrito sobre la muestra solo se muestra si es de la prueba activa; sin prueba elegida, un texto neutro
  function escribir() {
    const e = st.escrito[st.sel];
    const txt = e && e.k === st.activa ? e.txt : !st.activa ? 'Elija una prueba' : '';
    etqRes.visible = !!txt;
    if (txt) cambiarTexto(etqRes, txt, e && e.k === st.activa ? { ...OPT, color: '#1F4FA8', borde: '#C9D8F2' } : { ...OPT, color: '#5B667A' });
  }
  function elegir(s) {
    st.sel = s; st.prueba = null; st.pausa = false; colocar(s); escribir();
    notaEl.innerHTML = ''; mostrarEquipo(null); estadoBotones(); pintarTabla(); preg.hidden = true;
    if (predecir() && tieneTodas(s) && st.clase[s] == null) preguntarTipo();
    else if (st.activa) {
      // la prueba elegida sigue: en explorar corre sola sobre la muestra nueva; en predecir primero se pide la predicción
      if (!predecir()) probar(st.activa);
      else if (!st.res[s][st.activa]) preguntar(st.activa);
      else mostrarEquipo(st.activa);
    }
  }
  function pulsar(k) {
    st.activa = k; if (sesion) sesion.guardar(claveSesion, k);
    if (st.prueba === k && !st.listo) { st.pausa = !st.pausa; estadoBotones(); return; }
    if (predecir() && !st.res[st.sel][k]) { preguntar(k); return; }
    probar(k);
  }
  const opciones = (lista_, alElegir) => lista_.map((t, i) => h('button', { class: 'btn', onclick: () => alElegir(i) }, t));
  function preguntar(k) {
    const s = st.sel, d = MUESTRAS[s], P = PREGUNTAS[k];
    st.prueba = null; st.pausa = false; colocar(s); mostrarEquipo(k); etqRes.visible = false; estadoBotones();
    preg.hidden = false;
    preg.contenido(h('div', { class: 'preg' }, h('b', {}, `${d.n}: ${P.q}`), ...opciones(P.op, (i) => { st.eleccion = { s, k, i }; preg.contenido(h('div', { class: 'preg' }, `Usted predijo: “${P.op[i]}”. Veamos…`)); probar(k); })));
  }
  function preguntarTipo() {
    const s = st.sel, d = MUESTRAS[s];
    preg.hidden = false;
    preg.contenido(h('div', { class: 'preg' }, h('b', {}, `Con lo que vio, ¿qué es el ${d.n.split(' (')[0].toLowerCase()}?`), ...opciones(CLASES.map(c => TIPO[c]), (i) => {
      const bien = CLASES[i] === d.tipo;
      st.clase[s] = i; st.total++; if (bien) st.ok++;
      pintarTabla();
      const respuesta = () => preg.contenido(h('p', { class: 'preg-res ' + (bien ? 'ok' : 'no') }, `${bien ? '✓ Correcto' : '✗ No'}: es ${TIPO[d.tipo].toLowerCase()}. ${d.nota}`));
      if (!respuestaOculta(app)) { respuesta(); return; }
      preg.contenido(h('div', { class: 'preg' }, `Usted respondió: “${TIPO[CLASES[i]]}”.`, botonMostrar(() => { st.vistas[`${s}-tipo`] = true; pintarTabla(); respuesta(); })));
    })));
  }
  function cambiarModo(v) {
    st.modo = v; limpiarResultados(); elegir(st.sel);
    if (v === 'predecir') { preg.hidden = false; preg.contenido(h('div', { class: 'preg' }, 'Toque una prueba: antes de verla, anote qué cree que pasará.')); }
  }
  function mostrarEquipo(k) {
    eqBrillo.visible = k === 'brillo'; eqElec.visible = k === 'elec'; eqTerm.visible = k === 'term'; eqMal.visible = k === 'mal';
  }
  function probar(k) {
    colocar(st.sel); st.prueba = k; st.k = 0; st.pausa = false; st.listo = false; mostrarEquipo(k); etqRes.visible = false;
    st.calor = new Array(NSEG).fill(0); st.cayo = false;
    notaEl.innerHTML = ''; estadoBotones();
  }
  function terminar() {
    const s = st.sel, d = MUESTRAS[s], k = st.prueba;
    const e = st.eleccion && st.eleccion.s === s && st.eleccion.k === k ? st.eleccion : null;
    st.eleccion = null; st.listo = true;
    const bien = e ? e.i === PREGUNTAS[k].ok(d) : null;
    if (e) { st.preds[`${s}-${k}`] = bien; st.total++; if (bien) st.ok++; }
    st.res[s][k] = true; pintarTabla(); estadoBotones(); botones[k].avance(1);
    const txt = {
      brillo: d.metal > 0.5 ? `Brillo metálico: refleja la luz.` : d.metal > 0.2 ? 'Brilla poco.' : 'Opaco: no refleja la luz.',
      elec: d.elec >= 0.5 ? '¡La ampolleta se enciende!' : d.elec >= 0.15 ? 'La ampolleta brilla débil: conduce a medias.' : 'La ampolleta no enciende: no conduce.',
      term: d.term >= 0.5 ? 'El calor llegó rápido al otro extremo.' : d.term >= 0.2 ? 'El calor avanza lento.' : 'El calor casi no avanza: es un aislante.',
      mal: d.mal ? 'Se aplanó sin romperse: es maleable.' : 'Se quebró en pedazos: es frágil.',
    }[k];
    st.escrito[s] = { k, txt }; escribir();
    notaEl.innerHTML = '';
    notaEl.append(h('div', { class: 'resultado' }, h('p', { html: `<b>${d.n}</b>: ${txt}` }), h('p', { class: 'suave', html: d.nota })));
    if (e) {
      const entonces = () => (tieneTodas(s) ? h('button', { class: 'btn primario', onclick: preguntarTipo }, '¿Qué es entonces?') : null);
      const respuesta = () => preg.contenido(h('div', { class: 'preg' }, h('p', { class: 'preg-res ' + (bien ? 'ok' : 'no') }, `${bien ? '✓ Acertó' : '✗ No fue así'}: ${txt}`), entonces()));
      if (!respuestaOculta(app)) respuesta();
      else preg.contenido(h('div', { class: 'preg' }, `Usted predijo: “${PREGUNTAS[k].op[e.i]}”.`, botonMostrar(() => { st.vistas[`${s}-${k}`] = true; pintarTabla(); respuesta(); })));
    }
    if (tieneTodas(s)) {
      hito(PROGRESO, s);
      if (!predecir()) aviso(`Con las cuatro pruebas: el ${d.n.toLowerCase()} es ${TIPO[d.tipo].toLowerCase()}.`, 'ok', 4500, { explica: true });
    }
  }

  definirHitos(PROGRESO, Object.keys(MUESTRAS).length);
  elegir('Cu');
  // para las pruebas: qué muestra y qué prueba hay, y si hay texto escrito sobre la muestra
  app.extra.metales = { muestra: () => st.sel, activa: () => st.activa, corriendo: () => st.prueba, modo: () => st.modo, escrito: () => (etqRes.visible ? etqRes.userData.dice : ''), elegir, pulsar, sesion: () => (sesion ? sesion.leer(claveSesion, null) : null) };
  app.encuadrarLibre(new THREE.Box3(new THREE.Vector3(-8, -2.4, -3.4), new THREE.Vector3(8, 2.8, 2.8)), new THREE.Vector3(0, 0.85, 1), 1); // mirando más desde arriba: entre la bandeja y la muestra queda lugar para lo escrito

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(0.08, 0.08, 0.08);
  const enMarcha = () => !!st.prueba && !st.listo && !st.pausa;
  Object.assign(app.ganchos, {
    // las pruebas van en orden: al llegar a una, la tabla muestra hechas las anteriores de esta muestra
    probar: (k) => {
      limpiarResultados();
      for (const [q] of PRUEBAS) { if (q === k) break; st.res[st.sel][q] = true; }
      st.activa = k; pintarTabla(); preg.hidden = true; probar(k);
    },
    corriendo: enMarcha,
    completar: () => { for (let g = 0; g < 900 && enMarcha(); g++) escena.actualizar(1 / 60, st.t); },
    ejemplos: () => ({ ahora: st.sel, l: Object.entries(MUESTRAS).map(([s, d]) => ({ id: s, t: d.n, sub: s, poner: () => elegir(s) })) }),
    respuesta: () => { const d = MUESTRAS[st.sel], P = PREGUNTAS.elec; return `${d.n}: ${P.op[P.ok(d)].toLowerCase()}.`; },
  });
  const escena = {
    actualizar(dt, t) {
      clics.actualizar(dt, t);
      if (st.pausa) return;
      st.t += dt;
      const d = MUESTRAS[st.sel], k = st.prueba;
      if (!k) return;
      const antes = st.k; st.k += dt;
      if (!st.listo) botones[k].avance(k === 'term' ? Math.max(st.k / 7, st.calor[NSEG - 1] / 0.3) : st.k / DUR);
      if (k === 'brillo') {
        const on = suave(st.k / 1.8); // la linterna enciende de a poco
        luzSpot.intensity = 60 * on;
        const b = d.metal > 0.5 ? 1 : d.metal > 0.2 ? 0.35 : 0;
        destello.material.opacity = b * on * (0.7 + 0.3 * Math.sin(t * 5));
        destello.scale.setScalar(1.4 + b * 1.2);
        if (antes < DUR && st.k >= DUR) terminar();
      } else if (k === 'elec') {
        const nivel = d.elec >= 0.5 ? 1 : d.elec >= 0.15 ? 0.3 : 0;
        const on = suave(st.k / 2.2);
        bulbo.material.emissiveIntensity = 2.2 * nivel * on;
        halo.material.opacity = 0.85 * nivel * on;
        luzB.intensity = 25 * nivel * on;
        instE.count = nivel ? 40 : 0;
        if (nivel) {
          for (let i = 0; i < 40; i++) { const u = ((i / 40) + st.t * 0.12 * (0.3 + nivel)) % 1; _m.compose(puntoRuta(1 - u), _q, _s); instE.setMatrixAt(i, _m); }
          instE.instanceMatrix.needsUpdate = true;
        }
        if (antes < DUR && st.k >= DUR) terminar();
      } else if (k === 'term') {
        // el calor entra por el extremo izquierdo y avanza según la conductividad
        const c = st.calor, D = 0.4 + d.term * 9;
        c[0] = Math.min(1, c[0] + dt * 1.2);
        const nuevo = c.slice();
        for (let i = 1; i < NSEG; i++) nuevo[i] += D * dt * (c[i - 1] - c[i] + (i < NSEG - 1 ? c[i + 1] - c[i] : 0)) * 0.6;
        for (let i = 1; i < NSEG; i++) c[i] = Math.min(1, Math.max(0, nuevo[i]));
        const base = new THREE.Color(d.color), rojo = new THREE.Color('#FF4A1A');
        segs.forEach((m, i) => { m.material.color.copy(base).lerp(rojo, c[i] * 0.85); m.material.emissive.set('#FF3A0A'); m.material.emissiveIntensity = c[i] * 0.45; });
        // gota de cera en el extremo derecho
        const xf = L / 2 - 0.25;
        if (!st.cayo && c[NSEG - 1] > 0.3) { st.cayo = true; st.tCae = st.k; }
        if (st.cayo) { const f = suave((st.k - st.tCae) * 1.6); cera.position.set(xf, -0.56 - f * 1.36, 0.8); cera.scale.set(0.3, 0.22 - f * 0.08, 0.3); }
        else cera.position.set(xf, -0.56, 0.8);
        etqTerm.position.set(xf + 0.9, 0.6, 0.8); etqTerm.visible = !st.cayo;
        cambiarTexto(reloj, st.cayo ? `La cera cayó a los ${st.tCae.toFixed(1).replace('.', ',')} s` : `Tiempo: ${st.k.toFixed(1).replace('.', ',')} s`, OPT);
        if (!st.listo && ((st.cayo && st.k - st.tCae > 0.8) || st.k > 7)) terminar();
        llama.scale.y = 0.75 * (1 + 0.1 * Math.sin(t * 13));
      } else if (k === 'mal') {
        const f = st.k;
        // golpe: el martillo toma impulso, baja hasta tocar la muestra a los 1,6 s y vuelve a subir
        const baja = f < 1.6 ? suave((f - 0.6) / 1) : 1 - suave((f - 2.1) / 0.8);
        const impulso = f < 0.6 ? Math.sin((f / 0.6) * Math.PI / 2) : f < 1.6 ? 1 - suave((f - 0.6) / 1) : 0;
        martillo.position.y = 2.2 + impulso * 0.35 - baja * 2.54;
        if (antes < 1.6 && f >= 1.6) {
          if (d.mal) { /* se aplana */ }
          else {
            segs.forEach(m => { m.visible = false; });
            trozos.forEach((tz, i) => {
              tz.m.visible = true; tz.m.scale.set(rnd(0.25, 0.6), rnd(0.15, 0.35), rnd(0.2, 0.5));
              tz.m.position.set(rnd(-1.8, 1.8), 0, rnd(-0.2, 0.2)); tz.m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
              tz.v.set(rnd(-2.5, 2.5), rnd(1.5, 3.5), rnd(-1, 1.5)); tz.w.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5));
            });
          }
        }
        if (f >= 1.6 && d.mal) { const a = suave((f - 1.6) / 0.5); prueba.scale.set(1 + 0.22 * a, 1 - 0.55 * a, 1 + 0.35 * a); }
        trozos.forEach(tz => {
          if (!tz.m.visible) return;
          tz.v.y -= 9.8 * dt; tz.m.position.addScaledVector(tz.v, dt);
          if (tz.m.position.y < -1.05) { tz.m.position.y = -1.05; tz.v.multiplyScalar(0.3); tz.v.y = Math.abs(tz.v.y) * 0.3; tz.w.multiplyScalar(0.5); }
          tz.m.rotation.x += tz.w.x * dt; tz.m.rotation.y += tz.w.y * dt;
        });
        if (antes < DUR && f >= DUR) terminar();
      }
    },
    alPasar(ray) { return clics.alPasar(ray); },
    alTocar(ray) { clics.alTocar(ray); },
    salir() { clics.limpiar(); des.forEach(x => x.dispose()); instE.dispose(); },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
