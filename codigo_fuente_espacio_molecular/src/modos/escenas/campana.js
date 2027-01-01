// B3 · Lo primero que se ve en «Reacciones y ecuaciones» (1.7.0, OA 18): la reacción de verdad, en miniatura y encerrada en una campana de vidrio
// sobre una balanza. Nada entra ni sale, así que el número no cambia. Al reaccionar aparece la lupa y, después, la ecuación todavía sin coeficientes.
// Usa el kit de 1.° medio (kit_*.js). Las reacciones están en pistas_calc.js y la ecuación se arma en ../reacciones.js.
import * as THREE from 'three';
import { h, reproductor, controlesPantalla, menosMovimiento, IC } from '../../ui.js';
import { cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { PASOS_ENLACES, relatoEnlaces, enTramo, azar } from './reac_comun.js';
import { vidrio } from './util.js';
import { torno, juntar, manga, cristales, copias, geoClavo, vasoPrecipitado } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { tx } from './pistas_calc.js';
import { diorama, crearCapas, botonCapas } from './kit_diorama.js';
import { balanza, escala, tablero, MEDIR } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa } from './kit_lupa.js';

const PISO = 0.74, S = LIVIANO ? 20 : 32; // PISO: donde se apoyan las cosas, sobre el plato
const LLAMA = { agua: ['#7FA6E8', '#E6F0FF', '#C8504A'], metano: ['#2458E6', '#A9D4FF', '#D9A21B'], propano: ['#2458E6', '#A9D4FF', '#4E7FA8'], butano: ['#3A6BE8', '#FFD98A', '#7A5AA8'], hcl: ['#9DB98A', '#F0F7DC', '#C8504A'] };
const C = (x) => new THREE.Color(x);

// Cada fenómeno arma sus piezas y devuelve vivir(dt, k, arde): k es lo que ya reaccionó (0 a 1) y arde, la fuerza con que está pasando
const FENOMENOS = {
  llama(tl, g, id) {
    const [fuera, dentro, tono] = LLAMA[id], metal = tl.mat({ color: tono, metalness: 0.35, roughness: 0.4 });
    tl.malla(tl.guardar(torno([[0, 0], [0.4, 0], [0.46, 0.05], [0.46, 0.72], [0.4, 0.86], [0.15, 0.96], [0.1, 1.02], [0.1, 1.24], [0.15, 1.28], [0.07, 1.3]], S)), metal, 0, PISO, 0, g);
    const F = emisor(tl, { forma: 'llama', lugares: [[0, 0, 0], [0.05, 0.03, 2], [-0.04, 0.04, 4]], y: PISO + 1.26, alto: 0.85, r: 0.15, padre: g });
    F.llama({ fuera: C(fuera), dentro: C(dentro) });
    return (dt, k, arde) => F.vivir(dt, arde);
  },
  brasa(tl, g) {
    const m = tl.mat({ color: '#2A2724', emissive: '#FF5A1C', emissiveIntensity: 0, roughness: 0.95, flatShading: true }), c = cristales(tl, { tipo: 'trozo', n: 11, material: m, semilla: 3, padre: g });
    const F = emisor(tl, { forma: 'llama', lugares: [[-0.25, 0.1, 0], [0.22, 0.05, 2], [0, -0.15, 4]], y: PISO + 0.3, alto: 0.6, r: 0.13, padre: g }); F.llama({ fuera: C('#F08A1C'), dentro: C('#FFE38A') });
    return (dt, k, arde) => { const t = 1 - 0.8 * k; m.emissiveIntensity = 0.9 * arde; F.vivir(dt, arde); c.poner((i) => { const a = i * 2.4, R = i < 7 ? 0.5 * Math.sqrt((i + 0.4) / 7) : 0.24; return [Math.cos(a) * R * t, PISO + (i < 7 ? 0.17 : 0.42) * t, Math.sin(a) * R * t, 0.2 * t]; }); };
  },
  clavo(tl, g) {
    const m = tl.mat({ color: '#A7B0BC', metalness: 0.6, roughness: 0.4 }), limpio = C('#A7B0BC'), oxido = C('#9A4A20');
    tl.malla(tl.guardar(juntar([[0, -0.3, 0.1], [0.9, 0.05, 0.18], [-0.8, 0.3, 0.16], [0.3, 0.1, 0.34], [-0.35, -0.1, 0.36]].map(([a, z, y]) => [geoClavo().scale(0.5, 0.5, 0.5), [0, y, z], [0, a, Math.PI / 2]]))), m, 0, PISO, 0, g);
    const polvo = cristales(tl, { tipo: 'grano', n: 26, color: '#A65A2A', semilla: 6, padre: g });
    return (dt, k) => { m.color.copy(limpio).lerp(oxido, k); m.metalness = 0.6 - 0.55 * k; m.roughness = 0.4 + 0.5 * k; polvo.poner((i) => (i / 26 < k ? [1.5 * (azar(i, 1) - 0.5), PISO + 0.04, 1.1 * (azar(i, 2) - 0.5), 0.045] : null)); };
  },
  burbujas(tl, g) {
    const v = vasoPrecipitado(tl, { r: 0.72, alto: 1.55, y: PISO, padre: g }); v.liq.malla.visible = true; v.liq.nivel(0.85);
    const b = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 30 : 60, y: PISO + 0.12, ancho: 0.55, alto: 0.72, r: 0.055, padre: g }), e = emisor(tl, { forma: 'espuma', max: LIVIANO ? 26 : 50, y: PISO + 0.8, ancho: 0.56, alto: 0.16, r: 0.1, padre: g });
    return (dt, k, arde) => { b.vivir(dt, arde); e.vivir(0, arde * 0.9); };
  },
  planta(tl, g) {
    const v = vasoPrecipitado(tl, { r: 0.78, alto: 1.9, y: PISO, padre: g }); v.liq.malla.visible = true; v.liq.nivel(1.6);
    const ramas = [[-0.24, 1.15, 0.1], [0.05, 1.42, -0.08], [0.3, 1.05, 0.12]], hojas = ramas.flatMap(([x, a, z], r) => Array.from({ length: LIVIANO ? 9 : 14 }, (_, i) => { const q = i * 2.4 + r, y = 0.16 + (a - 0.16) * (i / 13); return [new THREE.OctahedronGeometry(1, 0).scale(0.17, 0.022, 0.06), [x * (0.6 + 0.5 * (y / a)) + 0.13 * Math.cos(q), y, z + 0.13 * Math.sin(q)], [0, -q, 0.35]]; }));
    tl.malla(tl.guardar(juntar([...ramas.map(([x, a, z]) => [manga([[x * 0.5, 0.06, z], [x * 0.9, a * 0.5, z], [x * 1.1, a, z]], 0.028, 5, 8), [0, 0, 0]]), ...hojas])), tl.mat({ color: '#3E9B4F', roughness: 0.6, side: THREE.DoubleSide }), 0, PISO, 0, g);
    // la lámpara, por fuera de la campana: la energía entra; la materia, no
    tl.malla(tl.guardar(juntar([[torno([[0.06, 0], [0.34, -0.42], [0.37, -0.42], [0.1, 0.06], [0, 0.08]], 20), [-2.3, 4.3, 0.3], [0, 0, 0.75]], [manga([[-2.9, 0, 0.3], [-3, 2.6, 0.3], [-2.75, 4.1, 0.3], [-2.34, 4.34, 0.3]], 0.05, 6, 14), [0, 0, 0]], [new THREE.CylinderGeometry(0.42, 0.46, 0.09, 20), [-2.9, 0.045, 0.3]]])), tl.mat({ color: '#3A4558', roughness: 0.5, side: THREE.DoubleSide }), 0, 0, 0, g);
    const luz = tl.basico({ color: '#FFE07A', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }); tl.malla(tl.guardar(new THREE.CylinderGeometry(0.3, 1.05, 2.5, 24, 1, true)), luz, -1.15, 3.05, 0.15, g).rotation.z = 0.75;
    const b = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 24 : 46, y: PISO + 0.5, ancho: 0.45, alto: 1.08, r: 0.045, semilla: 9, padre: g });
    return (dt, k, arde) => { luz.opacity = 0.08 + 0.2 * arde; b.vivir(dt, arde); };
  },
  // sodio y cloro: la llama amarilla y, al final, los cubos de sal
  sodio(tl, g) {
    tl.malla(tl.guardar(torno([[0, 0.02], [0.5, 0.02], [0.86, 0.16], [0.9, 0.2], [0.84, 0.22], [0.48, 0.08], [0, 0.08]], S)), tl.mat({ color: '#E9EDF2', roughness: 0.25 }), 0, PISO, 0, g);
    const metal = cristales(tl, { tipo: 'trozo', n: 3, color: '#C9CED6', semilla: 2, padre: g }), sal = cristales(tl, { tipo: 'cubo', n: 34, color: '#FFFFFF', semilla: 5, acostados: true, padre: g });
    const F = emisor(tl, { forma: 'llama', lugares: [[-0.14, 0, 0], [0.16, 0.05, 2]], y: PISO + 0.24, alto: 0.95, r: 0.17, padre: g }); F.llama({ fuera: C('#F2A200'), dentro: C('#FFF0A0') });
    return (dt, k, arde) => {
      F.vivir(dt, arde * enTramo(k, 0, 0.12)); metal.poner((i) => (k > 0.95 ? null : [[-0.2, 0.18, 0][i], PISO + 0.2, [0.05, -0.05, 0.25][i], 0.2 * Math.cbrt(1 - k)]));
      sal.poner((i) => { const t = enTramo(k, 0.3 + 0.5 * (i / 34), 0.5 + 0.5 * (i / 34)), a = i * 2.4, R = 0.56 * Math.sqrt(i / 34); return t < 0.05 ? null : [Math.cos(a) * R, PISO + 0.12 + 0.1 * (1 - R) * (i % 3), Math.sin(a) * R, 0.07 * t]; });
    };
  },
  // amoníaco: la rejilla caliente (el catalizador) y el papel húmedo que pasa de rojo a azul
  rejilla(tl, g) {
    const hilos = []; for (let i = -4; i <= 4; i++) { const L = 2 * Math.sqrt(0.6 - (i * 0.15) ** 2 * 0.95); hilos.push([new THREE.CylinderGeometry(0.018, 0.018, L, 5), [i * 0.15, 0, 0], [Math.PI / 2, 0, 0]], [new THREE.CylinderGeometry(0.018, 0.018, L, 5), [0, 0, i * 0.15], [0, 0, Math.PI / 2]]); }
    const m = tl.mat({ color: '#7C8594', emissive: '#FF4A14', emissiveIntensity: 0, metalness: 0.4, roughness: 0.5 }), rojo = C('#D9606A'), azul = C('#2F62C9'), papel = tl.mat({ color: '#D9606A', roughness: 0.9 });
    tl.malla(tl.guardar(juntar([...hilos, [new THREE.TorusGeometry(0.8, 0.035, 6, 32), [0, 0, 0], [Math.PI / 2, 0, 0]], ...[0, 1, 2].map((i) => [new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), [0.78 * Math.cos(i * 2.094), -0.42, 0.78 * Math.sin(i * 2.094)]])])), m, 0, PISO + 0.86, 0, g);
    tl.malla(tl.guardar(new THREE.BoxGeometry(0.26, 0.95, 0.02)), papel, 0.1, PISO + 1.95, 0.1, g); tl.malla(tl.guardar(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 5)), m, 0.1, PISO + 2.85, 0.1, g);
    return (dt, k, arde) => { m.emissiveIntensity = 0.85 * arde; papel.color.copy(rojo).lerp(azul, enTramo(k, 0.45, 0.95)); };
  },
};
const CON_AGUA = ['agua', 'metano', 'propano', 'butano'], GAS = { hcl: '#C4D23A', nacl: '#C4D23A' };

/** campana(app, tl, { reac, masa, selector }) → { caja, dir, actualizar, salir, … }. masa: gramos dentro de la campana · selector: la lista de reacciones */
export function campana(app, tl, { reac, masa, selector }) {
  const D = diorama(tl, { ancho: 7.4, fondo: 3.4, capas: [[0.2, '#D9C3A0'], [0.45, '#8C97A8']], apoyos: [[0, 0, 1.9, 1.3], [2.75, 0.2, 0.55, 0.4]] }), g = D.g;
  const B = balanza(tl, { nombre: 'Masa de todo, con los gases', unidad: 'g', max: 2 * masa, d: 1, ancho: 3.3, alto: 0.6, hondo: 2.3, plato: 1.52, padre: g, limite: null, palabras: { bien: 'No cambia' } });
  const E = escala(tl, { nombre: 'Ya reaccionó', unidad: '%', max: 100, x: 2.75, y: 0.06, z: 0.2, alto: 2.3, padre: g, palabras: { bien: 'Nada' } });
  const vid = tl.guardar(vidrio()); vid.opacity = 0.2;
  tl.malla(tl.guardar(torno([[1.3, 0], [1.44, 0], [1.44, 0.07], [1.33, 0.1], [1.33, 2.1], [1.22, 2.6], [0.94, 2.98], [0.5, 3.24], [0.14, 3.33], [0.1, 3.42], [0.2, 3.52], [0.2, 3.62], [0.1, 3.72], [0, 3.73]], S)), vid, 0, PISO - 0.02, 0, g).renderOrder = 6;
  const gas = GAS[reac.id] ? tl.mat({ color: GAS[reac.id], transparent: true, opacity: 0.3, roughness: 0.6, depthWrite: false }) : null;
  if (gas) tl.malla(tl.guardar(torno([[0, 0.02], [1.27, 0.02], [1.28, 2.08], [1.16, 2.56], [0.88, 2.9], [0.44, 3.14], [0, 3.2]], S)), gas, 0, PISO, 0, g).renderOrder = 5;
  // gotas de agua en el vidrio frío. Con forma propia (juntar): las transparentes se afinarían todas a la vez, aunque sean mínimas
  const nG = LIVIANO ? 26 : 48, gotas = CON_AGUA.includes(reac.id) ? copias(tl.guardar, juntar([[new THREE.SphereGeometry(1, 9, 6)]]), tl.mat({ color: '#8FC4EE', transparent: true, opacity: 0.85, roughness: 0.05 }), nG, g) : null;
  const vivir = FENOMENOS[reac.f](tl, g, reac.id), medidores = [B, E];

  const L = lupa(tl, { r: 3, desde: [0, 0, 0], caras: LIVIANO ? [9, 6, 8, 5] : [14, 9, 11, 7] }), pista = { lupa: false, ec: false };
  // varias veces la receta: así se ve la proporción y no los coeficientes ya escritos
  const suma = reac.r.reduce((s, [, n]) => s + n, 0), m = Math.max(1, Math.floor((LIVIANO ? 10 : 14) / suma)), K = (l) => l.map(([k, n]) => [k === 'NaCl' ? 'nacl' : k, n * m]);
  L.receta({ antes: K(reac.r), despues: K(reac.p) });
  const lado = (l) => l.map(([k]) => `? ${tx(k)}`).join(' + '), tLupa = tl.cartel('Por dentro', 0.46, 0, 0, 0), tEc = tl.cartel(`${lado(reac.r)} → ${lado(reac.p)}`, 0.5, 0, 0, 0), tMasa = tl.cartel(' ', 0.4, 0, 0.3, 1.22, { color: '#FFFFFF', contorno: '#17202E', fijo: true }, g); // el visor es oscuro en todos los temas
  for (const s of [tLupa, tEc, tMasa]) { s.userData.minPx = 22.6; s.userData.agranda = 2.6; }
  let alta = null, baja = false, sola = false;
  const caja = () => {
    const l = pista.lupa, b = baja ? 0.5 : 0;
    if (sola) return alta ? cajaDe(-3.4, 0.7, 3.4, 8, 0.6) : cajaDe(0.8, -3.95 - b, 7.6, 3.95, 0.6);
    if (alta) return l ? cajaDe(-4, -4.9, 4, 8, 1.2) : cajaDe(-3.9, -4.9, 3.9, 0.5, 1.6);
    return l ? cajaDe(-8.1, -4.2 - b, 7.6, 3.95, 1.2) : cajaDe(-8.1, -3.5, -0.3, 1.8, 1.6);
  };
  function colocar() {
    const a = esAlta(app), b = !a && esBaja(app); if (a === alta && b === baja) return;
    const primera = alta === null; alta = a; baja = b;
    g.position.set(a ? 0 : -4.2, a ? -4.1 : -2.7, 0);
    const lx = a ? 0 : 4.2, ly = a ? 4.35 : 0.15; L.desde([g.position.x, g.position.y + 2, 0.9]); L.mover(lx, ly, a ? 0.95 : 1); L.g.position.z = 1.9;
    tLupa.position.set(lx, ly + 3.35, 1.9); tEc.position.set(lx, ly - (a ? 3.35 : b ? 3.95 : 3.6), 1.9);
    if (!primera) app.cambiarEncuadre(caja());
  }
  const capas = crearCapas({ alCambiar(v) { const fue = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; ver(); if (fue !== v.lupa && alta !== null) app.cambiarEncuadre(caja()); } });
  function ver() { L.ver(pista.lupa); tLupa.visible = pista.lupa; tEc.visible = pista.ec; }

  const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: 'Reaccionar', icono: IC.play } }), relato = relatoEnlaces({ decir: (t) => app.anuncio.guia(t) });
  const casaS = h('span', { class: 'ec-sel' }, selector), dock = controlesPantalla(app, casaS, rep, h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, 'la campana')));
  dock.classList.add('una-fila');
  const casaM = h('div', { class: 'consigna km-casa' }), tab = tablero(medidores, 'La campana está cerrada: no entra ni sale nada.'); tab.classList.add('dos'); casaM.append(tab); app.centro.append(casaM);
  const verLupa = (si) => { sola = si; if (si) capas.avanzar(2); if (alta === null) colocar(); app.encuadrarLibre(caja(), v3(0, 0.14, 1), 1.04, { suave: true }); };
  app.atomos.poner({ titulo: 'Reacción y medidas', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[selector, casaS], [tab, casaM]], info: { titulo: 'Ver la lupa de cerca', alTocar: () => { app.cerrarHojas(); verLupa(!sola); } } });
  let listo = false, despierta = 0;
  colocar(); capas.avisar(); ver(); B.poner(masa); tl.escribir(tMasa, `${B.el.querySelector('.km-n').textContent} g`);
  relato.partir(`<b>${reac.n}.</b> Mire la balanza y toque «Reaccionar».`);
  return {
    caja, dir: v3(0, 0.16, 1), capas, lupa: L, rep, medidores, foto: () => ({ masa: B.valor, avance: E.valor }),
    actualizar(dt) {
      dt = Math.min(dt, 1 / 20); colocar();
      const s = rep.actualizar(dt), k = s.total ? s.t / s.total : 0;
      if (s.andando) capas.avanzar(1);
      relato.seguir(s); L.poner(k); L.mirar(app.camera);
      // la llama encendida del comienzo se mueve unos segundos y queda quieta: así la app descansa
      despierta = s.andando ? 0 : despierta + dt; const arde = s.fin ? 0 : k > 0 ? 1 - enTramo(k, 0.86, 0.99) : 0.75;
      vivir(s.andando || (!s.fin && despierta < 6 && !menosMovimiento()) ? dt : 0, k, arde);
      if (gas) gas.opacity = 0.02 + 0.3 * (1 - k);
      if (gotas) gotas.poner((i) => { const t = enTramo(k, 0.35 + 0.45 * (i / nG), 0.55 + 0.45 * (i / nG)), a = azar(i, 1) * 6.283, y = 0.5 + 1.6 * azar(i, 2); return t < 0.05 ? null : [1.3 * Math.cos(a), PISO + y - 0.25 * t * azar(i, 4), 1.3 * Math.sin(a), (0.035 + 0.035 * azar(i, 3)) * t]; });
      E.poner(Math.round(100 * enTramo(k, 0.05, 0.95))); E.decir(k <= 0 ? 'Nada todavía' : s.fin ? 'Todo' : 'Reaccionando');
      if (s.fin && !listo) { listo = true; capas.avanzar(2); app.anuncio.guia('La masa no cambió: son los mismos átomos. ¿Cuántas moléculas de cada una? <b>Arme la ecuación.</b>'); }
      if (!s.fin) listo = false;
    },
    salir() { app.atomos.quitar(); casaM.remove(); dock.remove(); },
  };
}
