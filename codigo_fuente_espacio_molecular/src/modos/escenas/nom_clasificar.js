// OA 19 · ¿Binario o ternario?: 17 modelos CPK que se llevan a su canasto (arrastrando, o tocando el modelo y después
// el canasto). Primero por cuántos elementos distintos tienen; en la segunda ronda, por familia.
import * as THREE from 'three';
import { h, boton } from '../../ui.js';
import { MOLECULAS } from '../../data/moleculas.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, v3, altaLibre, porForma } from './taller.js';
import { montar } from './reac_comun.js';
import { rotulo, escribir } from './estequio_comun.js';
import { txFormula, leerFormula } from './estequio_calc.js';
import { combinarIones, ionCation } from './nomenclatura_calc.js';
import { modelo, molecula as geoDe, oxoacidoGeo, geoIon, zigzag } from './nom_geometria.js';
import { dibujarModelo, leyendaCPK, nombreElemento } from './nom_comun.js';
import { cajita, juntar, juntarTonos, matMadera, sombras, sinToque } from '../../piezas.js';
import { deAtomo } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';
import { sonido } from '../../sonido.js';

const ion = (c, a) => () => modelo(combinarIones(c, a));
const mol = (f, familia) => () => ({ tipo: 'molecula', ...geoDe(f, familia) });
const etanol = () => { const m = MOLECULAS.find((x) => x.k === 'etanol'); return { tipo: 'molecula', at: m.at, b: m.b }; };
// NaHSO₄: el ion sodio y el ion hidrogenosulfato
const bisulfato = () => {
  const gc = geoIon(ionCation('Na1')), g = oxoacidoGeo('S', 4, 1), ga = { at: g.at.map(([s, x, y, z]) => [s, -x, y, z]), b: g.b, R: 1.9, poli: true }; // el H, lejos del sodio
  const l = zigzag(gc, ga, 1, 1);
  return { tipo: 'iones', iones: l.map((p) => ({ ...p, q: p.esCat ? 1 : -1, ion: null, geo: p.esCat ? gc : ga })) };
};

export const MUESTRAS = [
  { id: 'Li2O', geo: ion('Li1', 'O'), fam: 'oxido' }, { id: 'BaCl2', geo: ion('Ba2', 'Cl'), fam: 'sal' }, { id: 'Cl2O7', geo: mol('Cl2O7'), fam: 'oxido' },
  { id: 'KH', geo: ion('K1', 'H'), fam: 'hidr' }, { id: 'HBr', geo: mol('HBr'), fam: 'hidr', tx: 'HBr(ac)' }, { id: 'CS2', geo: mol('CS2'), fam: 'otro' },
  { id: 'KOH', geo: ion('K1', 'OH'), fam: 'base' }, { id: 'Fe(OH)2', geo: ion('Fe2', 'OH'), fam: 'base' }, { id: 'HNO2', geo: mol('HNO2', 'oxoácido'), fam: 'acido' },
  { id: 'NaClO', geo: ion('Na1', 'ClO'), fam: 'sal' }, { id: 'CaSO4', geo: ion('Ca2', 'SO4'), fam: 'sal' }, { id: 'CuCl', geo: ion('Cu1', 'Cl'), fam: 'sal' },
  { id: 'NH4Cl', geo: ion('NH4', 'Cl'), fam: 'sal' }, { id: 'NaHSO4', geo: bisulfato, fam: null }, { id: 'C2H5OH', geo: etanol, fam: null, organico: true },
  { id: 'Na2O2', geo: ion('Na1', 'O2'), fam: 'oxido' }, { id: 'SnO2', geo: ion('Sn4', 'O'), fam: 'oxido' },
];
export function claseDe(m) {
  if (m.organico) return 'otro';
  const n = Object.keys(leerFormula(m.id)).length;
  return n === 2 ? 'bin' : n === 3 ? 'ter' : 'otro';
}
export const RONDAS = [
  { canastos: [['bin', 'Binario'], ['ter', 'Ternario'], ['otro', 'Ni binario ni\nternario u orgánico']], de: claseDe, cuales: () => MUESTRAS },
  { canastos: [['oxido', 'Óxido o\nperóxido'], ['hidr', 'Hidruro o\nhidrácido'], ['base', 'Hidróxido'], ['acido', 'Oxoácido'], ['sal', 'Sal'], ['otro', 'Otro\ncovalente']], de: (m) => m.fam, cuales: () => MUESTRAS.filter((m) => m.fam) },
];
const PISTA = {
  bin: 'tiene 2 elementos distintos', ter: 'tiene 3 elementos distintos',
  oxido: 'es un óxido o un peróxido: oxígeno con otro elemento', hidr: 'es hidrógeno con un solo elemento más', base: 'lleva el grupo OH⁻ junto a un metal',
  acido: 'es un ácido con hidrógeno, un no metal y oxígeno', sal: 'es una sal: un catión con el anión de un ácido', cov: 'no es de ninguna de las otras familias',
};

// Los modelos son chicos y no se desarman: cada uno va en una sola malla, con el color de cada átomo pintado en ella
const BOLA = LIVIANO ? [12, 8] : [18, 12];
function enUnaMalla(g) {
  g.updateMatrixWorld(true);
  const alGrupo = g.matrixWorld.clone().invert(), M = new THREE.Matrix4(), o = new THREE.Object3D(), partes = [];
  g.traverse((m) => {
    if (!m.isMesh) return;
    M.multiplyMatrices(alGrupo, m.matrixWorld).decompose(o.position, o.quaternion, o.scale);
    const forma = m.geometry.type === 'SphereGeometry' ? new THREE.SphereGeometry(1, ...BOLA) : new THREE.CylinderGeometry(1, 1, 1, 8, 1);
    partes.push([[forma, o.position.toArray(), o.rotation.toArray().slice(0, 3), o.scale.toArray()], m.material.color]);
  });
  return juntarTonos(partes);
}
const BASE = -0.4; // la repisa donde se apoyan los modelos, bajo el centro de su fila
// Dónde va cada cosa. filas: alto de cada fila de modelos · util: ancho para repartirlos · mueble: medio ancho, y alto de los parantes ·
// cajones: [arriba, abajo] de cada fila de cajones · col y fila: separación de las fórmulas adentro · nombre: alto del nombre sobre su cajón
const ANCHA = { caja: [-7.4, -3.95, 7.4, 3.8], titulo: 3.55, filas: [2.45, 1.05], util: 14.2, mueble: [7.42, -1.08, 3.02], fondo: 1, ancho: 14.6, cajones: [[-1.045, -3.895]], col: 1.5, fila: 0.53, borde: 0.355, nombre: [0.565, 0.565], corta: (t) => t };
// en un celular vertical sobra alto: los modelos van en tres repisas y los seis cajones de la segunda ronda, en dos filas
const alta = (medio, cajones) => ({ caja: [-medio, cajones[cajones.length - 1][1] - 0.1, medio, 7.35], titulo: 7.0, filas: [6, 4.4, 2.8], util: 2 * medio - 0.4, mueble: [medio - 0.07, cajones[0][0] - 0.05, 6.55], fondo: 0.5, ancho: 2 * medio, cajones, col: (2 * medio / 3 - 0.12) / 2, fila: 0.7, borde: 0.5, nombre: [0.5, 0.75, 1.2], corta: (t) => t.replace('ni\nternario u', '\nni ternario\nu').replace(' \n', '\n') });
const ALTAS = [alta(5.1, [[-0.4, -4.1]]), alta(5.4, [[0.08, -1.5], [-2.95, -5.2]])];
const TONOS = ['#7F9BC4', '#C09A66', '#86AB90', '#AC8DB4', '#74A5AC', '#B9A768']; // un color por cajón, para distinguirlos: no dicen nada de la respuesta

export function escenaClasificar(app, grupo) {
  let ronda = 0;
  const forma = () => (altaLibre(app) ? ALTAS[ronda] : ANCHA), caja = () => cajaDe(...forma().caja), DIR = [0, 0.06, 1];
  let F = forma();
  const tl = montar(app, grupo, caja(), DIR, 25);
  const fin = cierre(app, 'nomenclatura/clasificar', [
    { id: 'clases', q: '¿Qué se cuenta para decir que un compuesto es binario o ternario?', op: ['Cuántos elementos distintos tiene', 'Cuántos átomos tiene', 'Cuántas moléculas hay'], ok: 0, si: 'Na₂O tiene 3 átomos, pero solo 2 elementos: es binario.', no: 'Piense en el Na₂O: tiene 3 átomos y es binario.' },
    { id: 'familias', q: '¿Qué tienen en común los hidróxidos?', op: ['Un metal unido al grupo OH⁻', 'Hidrógeno sin oxígeno', 'Un no metal con oxígeno'], ok: 0, si: 'KOH y Fe(OH)₂: el metal como catión y el OH⁻ como anión.', no: 'Mire los modelos de KOH y Fe(OH)₂.' },
  ], { unaVez: true });

  let items = [], canastos = [], elegido = null, arrastre = null, buenos = 0, malos = 0;
  const colorCanasto = tl.mat({ color: '#D9E2EE', roughness: 0.85 }), colorVivo = tl.mat({ color: '#1E6BFF', roughness: 0.6 });
  const marco = tl.mat({ color: '#F59E0B', roughness: 0.5 });
  let capa = new THREE.Group(); tl.raiz.add(capa);
  const formaZona = tl.guardar(new THREE.BoxGeometry(1.65, 1.5, 0.1)), invisible = tl.basico({ visible: false }), pintado = deAtomo(tl.mat({ vertexColors: true, roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9 })), hechos = new Map();
  const formaSel = tl.guardar(juntar([[1.7, 0.07, 0, 0.68], [1.7, 0.07, 0, -0.92], [0.07, 1.6, -0.82, -0.12], [0.07, 1.6, 0.82, -0.12]].map(([w, alto, x, y]) => [cajita(w, alto, 0.06, 0.02), [x, y, 0.2]])));
  const plastico = tl.mat({ vertexColors: true, roughness: 0.5 });
  let deRonda = []; // las formas del mueble cambian con la ronda: se sueltan al armar la otra
  const pasajero = (geo) => { deRonda.push(geo); return geo; };
  function mueble(R) {
    const [medio, abajo, arriba] = F.mueble, filas = F.cajones, porFila = R.canastos.length / filas.length, ancho = F.ancho / porFila, w = ancho - 0.18, lineas = (t) => t.split('\n').length;
    canastos = R.canastos.map(([id, t], i) => {
      const x = (i % porFila - (porFila - 1) / 2) * ancho, f = Math.floor(i / porFila), [y1, y0] = filas[f];
      const piso = tl.malla(pasajero(new THREE.BoxGeometry(w, y1 - y0, 0.12)), colorCanasto, x, (y1 + y0) / 2, -0.5, capa); // el fondo del cajón: es lo que se toca
      const rot = rotulo(tl, F.corta(t), x, y1 + F.nombre[lineas(F.corta(t)) - 1], { padre: capa, prio: 3, alto: [0.48, 0.86, 1.3][lineas(F.corta(t)) - 1] });
      return { id, t: t.replace('\n', ' '), x, y0, y1, ancho, piso, rot, ultima: f === filas.length - 1, dentro: [] };
    });
    // paredes, piso y borde de adelante: bajos, para que las fórmulas de adentro se lean enteras
    const paredes = pasajero(juntarTonos(canastos.flatMap(({ x, y0, y1 }, i) => [
      ...[-1, 1].map((s) => [cajita(0.14, y1 - y0 + 0.1, 1.15, 0.05), [x + s * (w / 2 - 0.03), (y1 + y0) / 2 + 0.03, 0]]),
      [cajita(w, 0.14, 1.15, 0.05), [x, y0 + 0.035, 0]], [cajita(w, 0.36, 0.12, 0.05), [x, y0 + 0.155, 0.54]], [cajita(w, 0.14, 0.2, 0.05), [x, y1 + 0.015, -0.48]],
    ].map((p) => [p, TONOS[i]]))));
    // repisas entre dos parantes, encima de los cajones. Van por detrás del centro: vistas desde abajo no tapan el pie de los modelos
    const repisas = pasajero(juntar([...F.filas.map((y) => [cajita(2 * medio, 0.1, F.fondo, 0.04), [0, y + BASE - 0.05, 0.1 - F.fondo / 2]]), ...[-1, 1].map((s) => [cajita(0.16, arriba - abajo, 0.34, 0.05), [s * medio, (arriba + abajo) / 2, -0.45]])]));
    capa.add(sinToque(new THREE.Mesh(paredes, plastico)), sinToque(new THREE.Mesh(repisas, matMadera(tl, '#C9A77C'))));
    pasajero(sombras(tl, filas[filas.length - 1][1] - 0.075, [[0, 0, medio * 1.03, 1.2]], capa).geometry);
  }
  const titulo = rotulo(tl, ' ', 0, F.titulo, { prio: 3, alto: 0.55 });
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const marcador = h('span', { class: 'dk-t' });
  const botones = h('div', { 'data-dock': '', 'data-junto': '', class: 'nom-canastos' });
  const bOtra = boton('Segunda ronda ›', () => cambiar(ronda === 0 ? 1 : 0), 'primario');
  const bReiniciar = boton('Empezar de nuevo', () => poner(ronda));
  app.panel.append(
    texto('Arrastre cada modelo a su canasto, o tóquelo y después toque el canasto.'),
    h('div', { 'data-dock': '' }, marcador, bReiniciar, bOtra),
    botones,
    aviso,
    h('div', { 'data-quedar': '' }, leyendaCPK(['H', 'O', 'C', 'N', 'S', 'Cl', 'Br', 'Li', 'Na', 'K', 'Ca', 'Ba', 'Fe', 'Cu', 'Sn'])),
    texto('Binario: 2 elementos distintos. Ternario: 3. El NH₄Cl tiene nitrógeno, hidrógeno y cloro: es ternario.', 'suave'),
    texto('En los compuestos iónicos se dibuja la proporción de iones; el sólido es una red.', 'suave'));

  const nota = (tipo, t) => { aviso.dataset.tipo = tipo; aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`; };

  function dibujarItem(m) {
    const g = new THREE.Group(); capa.add(g);
    const d = m.geo();
    const puntos = d.tipo === 'molecula' ? d.at.map((a) => [a[1], a[2], 0.45]) : d.iones.flatMap((i) => [[i.x, i.y, i.geo.R]]);
    const ancho = (k) => Math.max(...puntos.map((p) => p[k] + p[2])) - Math.min(...puntos.map((p) => p[k] - p[2]));
    if (!hechos.has(m.id)) {
      const suelto = new THREE.Group();
      dibujarModelo(tl, suelto, d, { escala: Math.min(0.5, 1.45 / ancho(0), 0.95 / ancho(1)), instanciar: false, simbolos: false });
      hechos.set(m.id, tl.guardar(enUnaMalla(suelto))); hechos.get(m.id).computeBoundingBox();
    }
    const modeloG = tl.malla(hechos.get(m.id), pintado, 0, BASE - hechos.get(m.id).boundingBox.min.y, Math.max(0, -0.05 - hechos.get(m.id).boundingBox.min.z), g); // parado en su repisa, sin que el borde le tape el pie
    // una placa invisible para tocar y arrastrar con comodidad, y el marco del elegido
    const zona = tl.malla(formaZona, invisible, 0, -0.1, 0.6, g);
    const sel = tl.malla(formaSel, marco, 0, 0, 0, g); sel.visible = false;
    const nombre = rotulo(tl, m.tx || txFormula(m.id), 0, -0.74, { padre: g, z: 0.8, alto: 0.4, prio: 2 });
    return { m, g, modeloG, zona, sel, nombre, casa: v3(), puesto: null };
  }
  // conservar: al girar el celular se arma de nuevo con la otra forma, sin perder lo que ya está en su canasto
  function poner(r, conservar = false) {
    const ya = conservar ? items.filter((q) => q.puesto).map((q) => q.m.id) : [];
    ronda = r; elegido = null; arrastre = null; buenos = 0; if (!conservar) malos = 0;
    tl.raiz.remove(capa); capa.traverse((o) => { if (o.isSprite) o.material.dispose(); }); capa = new THREE.Group(); tl.raiz.add(capa);
    deRonda.forEach((x) => x.dispose()); deRonda = [];
    const R = RONDAS[r];
    F = forma(); mueble(R); titulo.position.y = F.titulo;
    const lista = R.cuales();
    // parejos en cada fila; si sobran, uno más en las de arriba
    const nf = F.filas.length, sitios = F.filas.flatMap((y, f) => { const k = Math.floor(lista.length / nf) + (f < lista.length % nf ? 1 : 0); return Array.from({ length: k }, (_, i) => [i - (k - 1) / 2, y]); });
    const paso = F.util / Math.ceil(lista.length / nf);
    // mezcla fija: la misma en cada vuelta, pero sin ordenar por familia
    const orden = lista.map((m, i) => [(i * 5 + 3) % lista.length, m]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    items = orden.map((m, i) => {
      const q = dibujarItem(m);
      q.casa.set(sitios[i][0] * paso, sitios[i][1], 0);
      q.g.position.copy(q.casa);
      return q;
    });
    botones.replaceChildren(h('span', { class: 'dk-t' }, 'Va en:'), ...canastos.map((c) => { const b = boton(c.t.replace('Ni binario ni ternario u orgánico', 'Otro'), () => colocar(elegido, c), '', c.t); b.dataset.canasto = c.id; return b; }));
    escribir(tl, titulo, r ? 'Ronda 2: ¿de qué familia es?' : 'Ronda 1: ¿binario, ternario u otro?');
    bOtra.textContent = r ? 'Volver a la ronda 1' : 'Segunda ronda ›';
    nota('info', r ? 'Lleve cada compuesto a su familia.' : 'Cuente los elementos <b>distintos</b> de cada fórmula.');
    fin.decir(r ? 'Ahora clasifique por <b>familia</b>.' : `Clasifique los ${MUESTRAS.length} modelos en los <b>3 canastos</b>.`);
    ya.forEach((id) => { const q = items.find((o) => o.m.id === id), c = canastos.find((o) => o.id === R.de(q.m)); q.puesto = c.id; acomodar(q, c); buenos++; });
    pintar();
    app.despertar(600);
  }
  function pintar() {
    for (const q of items) q.sel.visible = q === elegido;
    marcador.textContent = `${buenos} de ${items.length}`;
    botones.querySelectorAll('button').forEach((b) => { b.disabled = !elegido; });
    for (const c of canastos) c.piso.material = colorCanasto;
  }
  function elegir(q) {
    if (!q || q.puesto) return;
    elegido = elegido === q ? null : q;
    if (elegido) nota('info', `Elegido: <b>${elegido.nombre.userData.texto}</b> (${Object.keys(leerFormula(q.m.id)).map(nombreElemento).join(', ')}). Ahora toque su canasto.`);
    pintar(); app.despertar(300);
  }
  // dentro del canasto queda solo la fórmula, en columnas
  function acomodar(q, c) {
    const columnas = Math.max(1, Math.floor((c.ancho - 0.1) / F.col));
    const i = c.dentro.length, fila = Math.floor(i / columnas);
    q.modeloG.visible = q.sel.visible = false;
    q.nombre.position.set(0, 0, 0.8);
    q.g.position.set(c.x + (i % columnas - (columnas - 1) / 2) * F.col, c.y1 - F.borde - fila * F.fila, 0.1);
    c.dentro.push(q);
  }
  function colocar(q, c) {
    if (!q || q.puesto) return;
    const bueno = RONDAS[ronda].de(q.m);
    const nombre = q.nombre.userData.texto;
    if (c.id === bueno) {
      q.puesto = c.id; acomodar(q, c); buenos++; elegido = null; sonido.tocar(buenos === items.length ? 'acierto:logro' : 'acierto');
      nota('ok', `✓ ${nombre} va en “${c.t}”.`);
    } else {
      malos++; q.g.position.copy(q.casa); sonido.tocar('aviso');
      const n = Object.keys(leerFormula(q.m.id)).length;
      nota('alerta', ronda === 0
        ? (q.m.organico ? `${nombre} tiene una cadena de carbono con hidrógeno: es un compuesto orgánico.` : n >= 4 ? `Cuente otra vez: ${nombre} tiene ${n} elementos distintos.` : `Todavía no: ${nombre} ${PISTA[bueno]}.`)
        : `Todavía no: ${nombre} ${PISTA[bueno === 'otro' ? 'cov' : bueno]}.`);
    }
    pintar();
    if (buenos === items.length) {
      nota('ok', `✓ Todos en su canasto${malos ? ` (${malos} intentos fallidos)` : ' a la primera'}.`);
      fin.preguntar(ronda ? 'familias' : 'clases');
    }
    app.despertar(600);
  }
  const plano = new THREE.Plane(v3(0, 0, 1), -0.6);
  const enPlano = (ray) => ray.ray.intersectPlane(plano, v3());
  const itemEn = (ray) => {
    const hit = ray.intersectObjects(items.filter((q) => !q.puesto).map((q) => q.zona), false)[0];
    return hit ? items.find((q) => q.zona === hit.object) : null;
  };
  const canastoEn = (p) => (p ? canastos.find((c) => Math.abs(p.x - c.x) <= c.ancho / 2 && p.y < c.y1 + 0.795 && (c.ultima || p.y > c.y0 - 0.2)) : null);

  // en el celular vertical cada ronda tiene su propio mueble: la cámara se acomoda
  function cambiar(r) { const antes = F; poner(r); if (F !== antes) app.encuadrarLibre(caja(), v3(...DIR)); }
  const repartir = porForma(app, [], () => { poner(ronda, true); app.encuadrarLibre(caja(), v3(...DIR)); }, undefined, altaLibre);
  repartir(); poner(0);
  app.ganchos.ronda = (r) => cambiar(r);
  app.extra.vida = {
    ronda: () => ronda, buenos: () => buenos, malos: () => malos, total: () => items.length, elegido: () => elegido?.m.id || null,
    pendientes: () => items.filter((q) => !q.puesto).map((q) => ({ id: q.m.id, x: q.g.position.x, y: q.g.position.y, destino: RONDAS[ronda].de(q.m) })),
    canasto: (id) => { const c = canastos.find((x) => x.id === id); return c ? { x: c.x, y: c.y0 + 0.35 * (c.y1 - c.y0) } : null; },
  };
  return {
    caja,
    actualizar() { repartir(); },
    alPresionar(ray) {
      const q = itemEn(ray);
      if (!q) return false;
      arrastre = { q, ini: enPlano(ray), movio: false };
      return true;
    },
    alArrastrar(ray) {
      if (!arrastre) return;
      const p = enPlano(ray);
      if (!p) return;
      if (!arrastre.movio && p.distanceTo(arrastre.ini) < 0.25) return;
      arrastre.movio = true;
      arrastre.q.g.position.set(p.x, p.y, 0.5);
      const sobre = canastoEn(p);
      for (const c of canastos) c.piso.material = c === sobre ? colorVivo : colorCanasto;
      app.despertar(200);
    },
    alSoltar(ray) {
      if (!arrastre) return;
      const { q, movio } = arrastre; arrastre = null;
      if (!movio) return elegir(q);
      const c = canastoEn(enPlano(ray));
      if (c) colocar(q, c); else { q.g.position.copy(q.casa); pintar(); app.despertar(300); }
    },
    alTocar(ray) {
      const hit = ray.intersectObjects(canastos.map((c) => c.piso), false)[0];
      if (!hit || !elegido) return;
      colocar(elegido, canastos.find((c) => c.piso === hit.object));
    },
    alPasar(ray) { return itemEn(ray) ? true : elegido && ray.intersectObjects(canastos.map((c) => c.piso), false).length ? 'pointer' : false; },
    salir() { fin.quitar(); deRonda.forEach((x) => x.dispose()); deRonda = []; tl.salir(); },
  };
}
