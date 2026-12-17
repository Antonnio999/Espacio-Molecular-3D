// OA 20 · Fotosíntesis en gramos: la planta fabrica glucosa con masa que viene del aire (CO₂) y del agua.
// Aquí los átomos no se “reordenan” uno a uno: el O₂ que sale viene del agua (ver la nota del panel).
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, liberarGrupo } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar, molecula, enTramo } from './reac_comun.js';
import { cifra, masaDeMol, masaAMasa, molAMol, txEcuacion } from './estequio_calc.js';
import { ECS, EJERCICIOS } from './estequio_datos.js';
import { rotulo, escribir, tablaMasas, campoRespuesta, corto, COLOR_FUERTE } from './estequio_comun.js';

const EC = ECS.fotosintesis;
// lugares de 1, 3 y 6 moléculas (en una o dos columnas)
const lugares = (n, x1, x2, ys) => (n === 1 ? [[(x1 + x2) / 2, ys[1]]] : n === 3 ? ys.map((y) => [(x1 + x2) / 2, y]) : [x1, x2].flatMap((x) => ys.map((y) => [x, y])));

export function escenaFotosintesis(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-7.2, -3.8, 7.2, 3.6), [0, 0.12, 1], 45);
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
  const hoja = tl.mat({ color: '#3FA34D', roughness: 0.55, transparent: true, opacity: 0.82 });
  const cuerpo = tl.bola(1, hoja, 0, 0.35, -0.5);
  cuerpo.scale.set(2.2, 1.35, 0.25);
  const vena = tl.mat({ color: '#2C7A38', roughness: 0.6 });
  tl.cil(0.07, 3.9, vena, 0, 0.35, -0.2).rotation.z = Math.PI / 2;
  for (const [x, a] of [[-0.9, 0.9], [-0.9, -0.9], [0.5, 0.9], [0.5, -0.9]]) tl.cil(0.045, 1.2, vena, x + 0.4, 0.35 + (a > 0 ? 0.45 : -0.45), -0.22).rotation.z = a > 0 ? -0.75 : 0.75;
  tl.cil(0.18, 1.2, vena, 0, -1.55, -0.45);
  const sol = tl.mat({ color: '#FFD23F', emissive: new THREE.Color('#C98A00'), emissiveIntensity: 0.7 });
  tl.bola(0.4, sol, -2.3, 2.35, -0.3);
  const rayos = [-0.35, 0, 0.35].map((d) => tl.varilla(v3(-1.85 + d * 0.2, 2.0 - d * 0.55, -0.3), v3(-0.95 + d, 1.2 - d * 0.6, -0.3), 0.045, sol));
  rotulo(tl, 'Luz', -3.15, 2.45);

  // balanza de dos platos, siempre nivelada
  const metal = tl.mat({ color: '#8A93A3', metalness: 0.5, roughness: 0.35 });
  const plato = tl.mat({ color: '#5B667A', metalness: 0.45, roughness: 0.35 });
  tl.caja(9.4, 0.13, 0.4, metal, 0, -2.5, 0);
  tl.cil(0, 0.75, plato, 0, -2.95, 0, undefined, { rb: 0.45 });
  for (const x of [-4.4, 4.4]) { tl.cil(0.06, 0.3, metal, x, -2.65, 0); tl.cil(1.15, 0.12, plato, x, -2.83, 0); }
  const lEntra = rotulo(tl, 'Entra\n— g', -4.4, -3.4, { prio: 2, alto: 0.96 });
  const lSale = rotulo(tl, 'Sale\n— g', 4.4, -3.4, { prio: 2, alto: 0.96 });

  rotulo(tl, txEcuacion(EC), 0, 3.3, { prio: 2, extra: COLOR_FUERTE });
  const lCO2 = rotulo(tl, 'CO₂\n—', -5.4, 2.5, { prio: 2, alto: 0.96 });
  const lO2 = rotulo(tl, 'O₂\n—', 5.4, 2.5, { prio: 2, alto: 0.96 });
  const lAgua = rotulo(tl, 'Agua por el tallo\n—', -2.9, -1.85, { prio: 2, alto: 0.96 });
  const lGlu = rotulo(tl, 'Glucosa\n—', 5.2, -1.55, { prio: 2, alto: 0.96 });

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

  const FILAS = [1.6, 0.6, -0.4], FILAS_AGUA = [0.35, -0.4, -1.15];
  function armar() {
    if (sub) liberarGrupo(app, sub);
    sub = new THREE.Group(); tl.raiz.add(sub);
    const poner = (k, x, y, escala = 0.6, simbolos = true) => { const m = molecula(k, escala, simbolos); m.position.set(x, y, 0); sub.add(m); return m; };
    mols = [];
    lugares(mol, -6.3, -4.45, FILAS).forEach(([x, y], i) => mols.push({ g: poner('co2', x, y), ini: v3(x, y, 0), meta: v3(-0.6 + (i % 2) * 0.3, 0.4, 0), entra: true, i }));
    lugares(mol, -3.4, -2.15, FILAS_AGUA).forEach(([x, y], i) => mols.push({ g: poner('h2o', x, y), ini: v3(x, y, 0), meta: v3(-0.2, 0.2, 0), entra: true, agua: true, i }));
    lugares(mol, 4.6, 6.2, FILAS).forEach(([x, y], i) => mols.push({ g: poner('o2', x, y), ini: v3(0.6, 0.5, 0), meta: v3(x, y, 0), entra: false, i }));
    glucosa = poner('glucosa', 2.3, -1.1, 0.4, false); // sin símbolos: no hay espacio para dibujarla más grande
    const m = masas();
    escribir(tl, lCO2, `CO₂\n${corto(mol)} mol · ${cifra(m.CO2)} g`);
    escribir(tl, lAgua, `Agua por el tallo\n${corto(mol)} mol · ${cifra(m.H2O)} g`);
    tabla.poner([
      { lado: 'r', f: 'CO2', mol, g: m.CO2 }, { lado: 'r', f: 'H2O', mol: molAMol(EC, 'CO2', mol, 'H2O'), g: m.H2O },
      { lado: 'p', f: 'C6H12O6', mol: molAMol(EC, 'CO2', mol, 'C6H12O6'), g: m.C6H12O6 }, { lado: 'p', f: 'O2', mol: molAMol(EC, 'CO2', mol, 'O2'), g: m.O2 },
    ]);
    rep.reiniciar(); listo = false;
    fin.decir('Elija cuántos mol de CO₂ entran y apriete <b>Hacer fotosíntesis</b>.');
  }
  armar();
  app.extra.vida = { t: () => rep.estado().t, mol: () => mol, masas, entra, sale };

  return {
    actualizar(dt) {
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
      sol.emissiveIntensity = k > 0 && k < 1 ? 0.8 + 0.3 * Math.sin(e.t * 9) : 0.7;
      rayos.forEach((r) => { r.visible = true; });
      const m = masas();
      escribir(tl, lO2, e.fin ? `O₂\n${corto(mol)} mol · ${cifra(m.O2)} g` : 'O₂\n? g');
      escribir(tl, lGlu, e.fin ? `Glucosa\n${cifra(molAMol(EC, 'CO2', mol, 'C6H12O6'), 3)} mol · ${cifra(m.C6H12O6)} g` : 'Glucosa\n? g');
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
    caja: () => cajaDe(-7.2, -3.8, 7.2, 3.6),
    salir() { fin.quitar(); tl.salir(); },
  };
}
