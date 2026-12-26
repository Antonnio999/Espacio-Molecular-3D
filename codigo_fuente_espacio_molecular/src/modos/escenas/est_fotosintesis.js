// OA 20 · Fotosíntesis en gramos: la planta fabrica glucosa con masa que viene del aire (CO₂) y del agua.
// Aquí los átomos no se “reordenan” uno a uno: el O₂ que sale viene del agua (ver la nota del panel).
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, ponerTexto, IC } from '../../ui.js';
import { GEO } from '../../graficos.js';
import { texto, liberarGrupo } from '../comun.js';
import { cierre, cajaDe, v3, altaLibre, porForma } from './taller.js';
import { montar, molecula, enTramo } from './reac_comun.js';
import { torno, juntar, mesa, matMetal, geoViga, geoPlatillo, geoHilos, sinToque } from '../../piezas.js';
import { TONO, unir, tubo, sol as elSol } from '../../paisaje.js';
import { LIVIANO } from '../../dispositivo.js';
import { cifra, masaDeMol, masaAMasa, molAMol, txEcuacion } from './estequio_calc.js';
import { ECS, EJERCICIOS } from './estequio_datos.js';
import { rotulo, escribir, tablaMasas, campoRespuesta, corto, COLOR_FUERTE } from './estequio_comun.js';

const EC = ECS.fotosintesis;
// lugares de 1, 3 y 6 moléculas (en una o dos columnas)
const lugares = (n, x1, x2, ys) => (n === 1 ? [[(x1 + x2) / 2, ys[1]]] : n === 3 ? ys.map((y) => [(x1 + x2) / 2, y]) : [x1, x2].flatMap((x) => ys.map((y) => [x, y])));

/* ---------- la planta: una hoja con su nervadura, el tallo y un macetero ---------- */
const LARGO = 3.3, MEDIO = 1.72, PARES = 7; // largo de la hoja, su medio ancho y cuántos pares de nervios
const BORDE = [[0, 0.03], [0.04, 0.26], [0.1, 0.53], [0.2, 0.85], [0.32, 1], [0.46, 0.95], [0.6, 0.79], [0.74, 0.53], [0.86, 0.27], [0.94, 0.11], [1, 0]];
const anchoEn = (u) => { let i = 0; while (i < BORDE.length - 2 && u > BORDE[i + 1][0]) i++; const [a, b] = [BORDE[i], BORDE[i + 1]], k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))), d = (j) => { const p = BORDE[Math.max(0, j - 1)], q = BORDE[Math.min(BORDE.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = b[0] - a[0];
  return Math.max(0, (2 * k ** 3 - 3 * k * k + 1) * a[1] + (k ** 3 - 2 * k * k + k) * h * d(i) + (3 * k * k - 2 * k ** 3) * b[1] + (k ** 3 - k * k) * h * d(i + 1)); };
// punto de la hoja: u va del tallo a la punta; v, de un borde (−1) al otro (1). Entre nervio y nervio la hoja se abomba
function enHoja(u, v, alza = 0) {
  const a = Math.abs(v), w = anchoEn(u), onda = Math.cos(2 * Math.PI * (u - 0.15 * a - 0.09) * PARES / 0.8);
  return [0.16 * Math.sin(Math.PI * u) + v * w * MEDIO * (1 + 0.018 * a ** 5 * Math.sin(u * 70)), LARGO * u, w * (0.3 * a - 0.42 * a ** 2.3) - 0.02 * onda * Math.min(1, a * 4) * w + 0.35 * Math.sin(u * 2.4) - 0.3 * u * u + alza];
}
function geoLamina(chica) {
  const N = chica ? 16 : LIVIANO ? 36 : 64, M = chica ? 4 : LIVIANO ? 7 : 11, pos = [], col = [], idx = [], [centro, borde, nervio] = ['#6DBB5C', '#358B49', '#A9D585'].map((c) => new THREE.Color(c)), c = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = -M; j <= M; j++) {
    const u = i / N, v = j / M, a = Math.abs(v), cerca = Math.max(0, -Math.cos(2 * Math.PI * (u - 0.15 * a - 0.09) * PARES / 0.8 + Math.PI)) ** 6;
    pos.push(...enHoja(u, v)); c.copy(centro).lerp(borde, a ** 0.8).lerp(nervio, 0.35 * cerca * (1 - a)); col.push(c.r, c.g, c.b);
  }
  const W = 2 * M + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j < 2 * M; j++) { const a = i * W + j; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
}
const VENA = '#CFE8A6';
const nervadura = (chica) => [{ geo: tubo(Array.from({ length: 9 }, (_, i) => [...enHoja(i / 8, 0, 0.012), 0.062 * (1 - 0.85 * i / 8)]), 6, chica ? 8 : 20), tono: VENA },
  ...Array.from({ length: PARES * 2 }, (_, i) => { const lado = i % 2 ? 1 : -1, u0 = 0.09 + 0.8 * Math.floor(i / 2) / PARES; return { geo: tubo([0.01, 0.3, 0.6, 0.9].map((a) => [...enHoja(Math.min(0.99, u0 + 0.15 * a), lado * a, 0.012), 0.03 * (1 - 0.75 * a)]), chica ? 3 : 5, chica ? 3 : 6), tono: VENA }; })];
function planta(tl, base) {
  const hoja = (en, giro, escala) => [{ geo: geoLamina(escala < 1) }, ...nervadura(escala < 1)].map((p) => ({ ...p, en, giro, escala }));
  const g = unir([...hoja(base, [-0.06, 0, -0.1], 1), ...hoja([0.03, -1.62, -0.62], [-0.3, 0.2, -1.15], 0.3), ...hoja([0.0, -1.5, -0.62], [-0.3, -0.2, 1.2], 0.26),
    { geo: tubo([[0.02, -2.42, -0.72, 0.13], [0.05, -1.9, -0.68, 0.105], [0.0, -1.4, -0.6, 0.09], [base[0], base[1] + 0.06, base[2], 0.07]], LIVIANO ? 7 : 10), tono: '#5F9E4E' }]);
  sinToque(tl.malla(tl.guardar(g), tl.mat({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 })));
  // macetero de greda con su tierra
  sinToque(tl.malla(tl.guardar(torno([[0, 0], [0.4, 0], [0.43, 0.03], [0.56, 0.76], [0.64, 0.78], [0.66, 0.82], [0.66, 1.0], [0.63, 1.03], [0.57, 1.03], [0.55, 0.9], [0, 0.9]])), tl.mat({ color: '#B97A58', roughness: 0.9 }), 0, -3.3, -0.75));
  sinToque(tl.malla(tl.guardar(torno([[0.56, 0], [0.3, 0.05], [0, 0.07]])), tl.mat({ color: '#6B5442', roughness: 1 }), 0, -2.39, -0.75));
}
// rayos de luz: franjas que nacen en el Sol y se deshacen en la hoja
function geoRayos(tiras) {
  const pos = [], col = [], idx = [];
  tiras.forEach(([x0, y0, x1, y1, w0, w1], k) => {
    const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
    [[x0, y0, w0, 0.95], [x1, y1, w1, 0]].forEach(([x, y, w, a]) => [-1, 1].forEach((s) => { pos.push(x + nx * w * s, y + ny * w * s, 0); col.push(1, 1, 1, a); }));
    const b = k * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  });
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return geo;
}

// Una molécula en pocos dibujos: una malla por material, con los símbolos en su lugar. Con 6 mol hay 18 moléculas a la vista
const OCULTO = new THREE.MeshBasicMaterial({ visible: false });
function aligerar(m, chica) {
  const por = new Map(); m.updateMatrixWorld(true);
  m.traverse((o) => { if (!o.isMesh) return; const l = por.get(o.material) || []; if (!l.length) por.set(o.material, l); l.push(o); });
  por.forEach((l, mat) => {
    const o = new THREE.Mesh(juntar(l.map((q) => [(chica && q.geometry === GEO.esfera ? GEO.esferaB : q.geometry).clone().applyMatrix4(q.matrixWorld)])), mat);
    o.userData.soloGeo = true; l.forEach((q) => { q.material = OCULTO; }); m.add(o); // el material es de todos: solo se suelta la forma
  });
  return m;
}

// En un celular vertical sobra alto y falta ancho: los gases suben, y el agua y la glucosa llevan su nombre al lado, en líneas cortas
const SUBE = 2.25;

export function escenaFotosintesis(app, grupo) {
  const caja = () => (altaLibre(app) ? cajaDe(-7.2, -4.4, 7.2, 6.8) : cajaDe(-7.2, -3.8, 7.2, 3.6)), DIR = [0, 0.12, 1];
  const tl = montar(app, grupo, caja(), DIR, 45);
  const hechas = new Set();
  const fin = cierre(app, 'estequiometria/fotosintesis', [
    { id: 'origen', q: '¿De dónde sale la masa de la glucosa?', op: ['Del CO₂ del aire y del agua', 'De la tierra', 'De la luz'], ok: 0,
      si: 'Los átomos de C, H y O vienen del CO₂ y del agua.', no: 'Mire qué moléculas entran a la hoja.', alAcertar: () => hechas.add('origen') },
    { id: 'masa', q: 'Entran 372 g entre CO₂ y agua. ¿Cuánto sale en total?', op: ['372 g', '180 g', 'Más, porque la planta crece'], ok: 0,
      si: 'La masa se conserva: 180,16 g de glucosa y 191,99 g de O₂.', no: 'Mire la balanza: compare lo que entra y lo que sale.', alAcertar: () => hechas.add('masa') },
    { id: 'limita', q: '44 g de CO₂ con solo 10 g de agua. ¿Qué limita?', op: ['El agua: harían falta 18 g', 'El CO₂', 'La luz'], ok: 0,
      si: 'Para 44 g de CO₂ se necesitan 18 g de agua; con 10 g el agua se acaba primero.', no: 'Calcule cuánta agua pide 44 g de CO₂ (6 mol de H₂O por cada 6 de CO₂).', alAcertar: () => hechas.add('limita') },
  ]);

  // hoja, tallo y luz
  mesa(tl, { ancho: 4.6, fondo: 2.7, alto: 0.26, y: -3.3, z: -0.25, apoyos: [[0, -0.5, 0.62, 0.5], [0, 0.45, 0.8, 0.5]] });
  planta(tl, [0, -0.95, -0.5]);
  const sol = sinToque(tl.malla(tl.guardar(elSol({ r: 0.34 })), tl.basico({ vertexColors: true, toneMapped: false }), -2.3, 2.35, -0.3));
  const rayos = sinToque(tl.malla(tl.guardar(geoRayos([[-2.02, 2.26, -0.45, 1.75, 0.045, 0.13], [-2.05, 2.12, -0.6, 1.05, 0.045, 0.14], [-2.17, 2.04, -1.0, 0.45, 0.045, 0.13]])), tl.basico({ color: '#FFC21F', vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true }), 0, 0, 0.05));
  const lLuz = rotulo(tl, 'Luz', -3.15, 2.45);

  // balanza de dos platos, siempre nivelada
  const YB = -2.42, hierro = matMetal(tl);
  tl.malla(tl.guardar(juntar([[torno([[0, 0], [0.72, 0], [0.76, 0.03], [0.76, 0.09], [0.7, 0.13], [0.2, 0.17], [0.11, 0.26], [0.085, 0.4], [0.085, 0.8], [0.14, 0.84], [0, 0.84]]), [0, -3.3, 0.2]], [geoViga(9.0, 0.26, 0.14), [0, YB, 0.2]], [torno([[0, 0], [0.13, 0.02], [0.17, 0.12], [0.1, 0.22], [0, 0.25]]), [0, YB + 0.1, 0.2]],
    ...[-4.4, 4.4].map((x) => [geoHilos(1.12, 0.42, 0.024), [x, YB - 0.43, 0.2]])])), hierro);
  tl.malla(tl.guardar(juntar([-4.4, 4.4].map((x) => [geoPlatillo(1.15), [x, YB - 0.43, 0.2]]))), tl.mat({ color: '#6E7A8F', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
  const lEntra = rotulo(tl, 'Entra\n— g', -4.4, -3.45, { prio: 2, alto: 0.96 });
  const lSale = rotulo(tl, 'Sale\n— g', 4.4, -3.45, { prio: 2, alto: 0.96 });

  const lEc = rotulo(tl, txEcuacion(EC), 0, 3.3, { prio: 2, extra: COLOR_FUERTE });
  const lCO2 = rotulo(tl, 'CO₂\n—', -5.4, 2.5, { prio: 2, alto: 0.96 });
  const lO2 = rotulo(tl, 'O₂\n—', 5.4, 2.5, { prio: 2, alto: 0.96 });
  const lAgua = rotulo(tl, 'Agua por el tallo\n—', -2.95, -1.75, { prio: 2, alto: 0.96 });
  const lGlu = rotulo(tl, 'Glucosa\n—', 5.2, -1.55, { prio: 2, alto: 0.96 });
  let alta = altaLibre(app);
  const enLineas = (nombre, cuanto) => (alta ? `${nombre.replace(' por ', ' por\n')}\n${cuanto.replace(' · ', '\n')}` : `${nombre}\n${cuanto}`);

  let mol = 1, sub = null, listo = false, mols = [], glucosa = null;
  const rep = reproductor({ pasos: [{ t: 'Fotosíntesis', dur: 6 }], accion: { texto: 'Hacer fotosíntesis', icono: IC.play } });

  const masas = () => {
    const co2 = masaDeMol(mol, 'CO2');
    const [agua, glu, o2] = ['H2O', 'C6H12O6', 'O2'].map((f) => masaAMasa(EC, 'CO2', co2, f));
    return { CO2: co2, H2O: agua, C6H12O6: glu, O2: o2 };
  };
  const entra = () => { const m = masas(); return m.CO2 + m.H2O; };
  const sale = () => { const m = masas(); return m.C6H12O6 + m.O2; };

  const tabla = tablaMasas();
  const resp = campoRespuesta(EJERCICIOS.fotosintesis);
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const seg = segmentado([['1', '1 mol'], ['3', '3 mol'], ['6', '6 mol']], '1', (v) => { mol = +v; armar(); });
  app.panel.append(
    texto('La planta fabrica <b>glucosa</b> con la masa del <b>CO₂</b> del aire y del <b>agua</b>. La luz pone la energía.'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'CO₂'), seg),
    h('div', { 'data-dock': '' }, rep), estado,
    seccion('Las masas', tabla.el),
    seccion('Calcule usted', resp.el),
    texto('Es la ecuación <b>resumida</b>. El O₂ que sale viene del <b>agua</b>: en detalle entran 12 moléculas de agua y la planta devuelve 6.', 'suave'),
    texto('La luz aporta <b>energía</b>, no masa. En biología, la luz puede ser un <i>factor limitante</i> (hace más lenta la fotosíntesis). Eso es distinto del <i>reactivo limitante</i>, que es la sustancia que se acaba primero.', 'suave'),
    texto('Con la glucosa la planta arma almidón y celulosa, y los seres vivos obtienen energía al respirarla.', 'suave'),
    h('div', { 'data-quedar': '' }, boton('Ver biomoléculas ›', () => app.irModo('entorno', 'bio'))));

  const FILAS = [1.5, 0.55, -0.4], FILAS_AGUA = [0.5, -0.2, -0.9];
  function armar() {
    if (sub) liberarGrupo(app, sub);
    sub = new THREE.Group(); tl.raiz.add(sub);
    const poner = (k, x, y, escala = 0.6, simbolos = !(LIVIANO && mol === 6)) => { const m = aligerar(molecula(k, escala, simbolos), mol === 6 || !simbolos); m.position.set(x, y, 0); sub.add(m); return m; };
    mols = [];
    const talla = mol === 6 ? 0.5 : 0.6; // en dos columnas van un poco más chicas, para que no se topen; en el celular, además, sin letras: no se alcanzan a leer
    lugares(mol, -6.4, -4.5, FILAS).forEach(([x, y], i) => mols.push({ g: poner('co2', x, y, talla), y, ini: v3(x, y, 0), meta: v3(-0.6 + (i % 2) * 0.3, 0.4, 0), entra: true, i }));
    lugares(mol, -3.4, -2.15, FILAS_AGUA).forEach(([x, y], i) => mols.push({ g: poner('h2o', x, y, talla), ini: v3(x, y, 0), meta: v3(-0.2, 0.2, 0), entra: true, agua: true, i }));
    lugares(mol, 4.6, 6.2, FILAS).forEach(([x, y], i) => mols.push({ g: poner('o2', x, y), y, ini: v3(0.6, 0.5, 0), meta: v3(x, y, 0), entra: false, i }));
    glucosa = poner('glucosa', 2.3, -1.1, 0.4, false); // sin símbolos: no hay espacio para dibujarla más grande
    subirGases();
    const m = masas();
    escribir(tl, lCO2, `CO₂\n${corto(mol)} mol · ${cifra(m.CO2)} g`);
    escribirAgua();
    tabla.poner([
      { lado: 'r', f: 'CO2', mol, g: m.CO2 }, { lado: 'r', f: 'H2O', mol: molAMol(EC, 'CO2', mol, 'H2O'), g: m.H2O },
      { lado: 'p', f: 'C6H12O6', mol: molAMol(EC, 'CO2', mol, 'C6H12O6'), g: m.C6H12O6 }, { lado: 'p', f: 'O2', mol: molAMol(EC, 'CO2', mol, 'O2'), g: m.O2 },
    ]);
    rep.reiniciar(); listo = false;
    fin.decir('Elija cuántos mol de CO₂ entran y apriete <b>Hacer fotosíntesis</b>.');
  }
  // el CO₂ de la izquierda y el O₂ de la derecha
  function subirGases() { mols.forEach((q) => { if (!q.agua) (q.entra ? q.ini : q.meta).y = q.y + (alta ? SUBE : 0); }); }
  function escribirAgua() { escribir(tl, lAgua, enLineas('Agua por el tallo', `${corto(mol)} mol · ${cifra(masas().H2O)} g`)); }
  const repartir = porForma(app, [[lEntra, [-4.4, -3.45], [-4.4, -3.75]], [lSale, [4.4, -3.45], [4.4, -3.75]], [lLuz, [-3.15, 2.45], [-2.3, 3.15]], [lEc, [0, 3.3], [0, 6.4]],
    [lCO2, [-5.4, 2.5], [-4.5, 4.95]], [lO2, [5.4, 2.5], [4.5, 4.95]], [lAgua, [-2.95, -1.75], [-5.5, -0.35]], [lGlu, [5.2, -1.55], [5.35, -0.75]]],
  () => app.encuadrarLibre(caja(), v3(...DIR)), (a) => { alta = a; subirGases(); escribirAgua(); }, altaLibre);
  armar(); repartir();
  app.extra.vida = { t: () => rep.estado().t, mol: () => mol, masas, entra, sale };

  return {
    actualizar(dt) {
      repartir();
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const k = e.total ? e.t / e.total : 0;
      mols.forEach((q) => {
        if (q.entra) {
          const s = enTramo(k, 0.03 + q.i * 0.02, 0.5 + q.i * 0.02);
          q.g.position.lerpVectors(q.ini, q.meta, s);
          if (q.agua && s > 0 && s < 1) q.g.position.y += Math.sin(Math.PI * s) * -0.7;
          q.g.scale.setScalar(Math.max(0.001, 1 - enTramo(s, 0.75, 1)));
          q.g.visible = s < 0.999;
        } else {
          const s = enTramo(k, 0.55 + q.i * 0.02, 0.9 + q.i * 0.02);
          q.g.position.lerpVectors(q.ini, q.meta, s);
          q.g.scale.setScalar(Math.max(0.001, enTramo(s, 0, 0.3)));
          q.g.visible = s > 0.001;
        }
      });
      const g = enTramo(k, 0.6, 0.95);
      glucosa.visible = g > 0.001;
      glucosa.position.set(2.3 * g, 0.35 - 1.45 * g, 0);
      glucosa.scale.setScalar(Math.max(0.001, enTramo(g, 0, 0.4)));
      const late = k > 0 && k < 1 ? Math.sin(e.t * 6) : 0; // mientras fabrica, la luz late
      sol.scale.setScalar(1 + 0.05 * late); rayos.material.opacity = 0.75 + 0.25 * late;
      const m = masas();
      escribir(tl, lO2, e.fin ? `O₂\n${corto(mol)} mol · ${cifra(m.O2)} g` : 'O₂\n? g');
      escribir(tl, lGlu, e.fin ? enLineas('Glucosa', `${cifra(molAMol(EC, 'CO2', mol, 'C6H12O6'), 3)} mol · ${cifra(m.C6H12O6)} g`) : 'Glucosa\n? g');
      escribir(tl, lEntra, `Entra\n${cifra(entra())} g`);
      escribir(tl, lSale, e.fin ? `Sale\n${cifra(sale())} g` : 'Sale\n? g');
      ponerTexto(estado, e.fin ? `Entran ${cifra(entra())} g y salen ${cifra(sale())} g: la masa se conserva.` : e.nuevo ? 'Todo listo.' : 'La hoja toma CO₂ y agua.');
      estado.hidden = false;
      if (e.fin && !listo) {
        listo = true;
        if (!hechas.has('origen')) fin.preguntar('origen');
        else if (mol === 6 && !hechas.has('masa')) fin.preguntar('masa');
        else if (!hechas.has('limita')) fin.preguntar('limita');
        else if (!hechas.has('masa')) fin.preguntar('masa');
      }
      if (!e.fin) listo = false;
    },
    caja,
    salir() { fin.quitar(); tl.salir(); },
  };
}
