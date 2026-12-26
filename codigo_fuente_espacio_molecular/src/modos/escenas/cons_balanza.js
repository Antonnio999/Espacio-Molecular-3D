// OA 18 · Abierto o cerrado: la misma reacción en una balanza, con el matraz abierto, con tapón o con un globo.
// Todo se dibuja desde el instante que pide el reproductor. Las cuentas están en conservacion_calc.js.
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, carrusel, menuCapas, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar, nube, azar, molecula, enTramo } from './reac_comun.js';
import { cifra, txEcuacion } from './estequio_calc.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { REACCIONES, RECIPIENTES, admite, lectura, veredicto, alcanceTapado, gasDe } from './conservacion_calc.js';
import { balanza, matraz, COLOR_OK, PANTALLA } from './cons_comun.js';
import { vidrio } from './util.js';
import { vasoPrecipitado, burbujas as burbujasDe, termometro, copias, torno, juntar } from '../../piezas.js';
import { sonido } from '../../sonido.js';
import { crearCruce } from '../../sonido_app.js';

// “Datos de laboratorio” deja aquí el montaje que se quiere probar
export const preset = { montaje: null };

const NOMBRE_REC = { abierto: 'Matraz abierto', tapon: 'Con tapón', globo: 'Con globo' };
const DETALLE = {
  bicarbonato: '<b>80,00 g</b> de vinagre (5 % de ácido acético) y <b>1,50 g</b> de bicarbonato.',
  herrumbre: '<b>2,00 g</b> de virutilla de acero que arde en el aire.',
  precipitado: '<b>2,22 g</b> de cloruro de calcio en 50,00 g de agua y <b>2,12 g</b> de carbonato de sodio en 50,00 g de agua.',
};
const PREDICCION = { sube: 'sube', baja: 'baja', igual: 'queda igual' };
const MINI = { bicarbonato: ['C', 'O', 'O'], herrumbre: ['Fe', 'Fe', 'O'], precipitado: ['Ca', 'C', 'O'] };
const TEMP = { bicarbonato: -2, herrumbre: 60, precipitado: 0 }; // cambios ilustrativos, en °C
const Y_BAL = -3.6, ESC = 1.1;

export function escenaBalanza(app, grupo) {
  const caja = cajaDe(-5.1, -3.75, 5.1, 3.5);
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40);
  const pre = preset.montaje; preset.montaje = null;
  const op = { reaccion: pre?.reaccion || 'bicarbonato', recipiente: pre?.recipiente || 'abierto', fraccion: 1, atomos: true, termo: !!pre?.termometro, vacio: false };
  const decimales = pre?.decimales || 2;
  let pred = null;

  const fin = cierre(app, 'conservacion/abierto', [
    { id: 'tapon', q: 'Con el tapón puesto, ¿cambió la masa?', op: ['No, se conservó', 'Sí, aumentó', 'Sí, disminuyó'], ok: 0,
      si: 'Nada entra ni sale: los átomos solo se reordenan dentro.', no: 'Compare la balanza antes y después.' },
    { id: 'abierto', q: 'En el matraz abierto la masa bajó. ¿Se destruyó materia?', op: ['No: salió como CO₂', 'Sí, se gastó al reaccionar', 'Sí, se transformó en calor'], ok: 0,
      si: 'Los átomos solo cruzaron el borde del sistema: siguen existiendo en el aire.', no: 'Active “Átomos dentro y fuera”: ¿dónde quedaron?' },
    { id: 'precipitado', q: 'Se formó un sólido blanco. ¿Por qué la masa no cambió?', op: ['No entró ni salió nada', 'Los sólidos no pesan más', 'El agua se evaporó'], ok: 0,
      si: 'Los mismos átomos pasaron de disueltos a formar CaCO₃: siguen dentro del matraz.', no: 'Mire el recuento de átomos dentro del sistema.' },
  ], { unaVez: true });

  /* ---------- montaje ---------- */
  const bal = balanza(tl, 0, Y_BAL);
  const pantalla = rotulo(tl, ' ', 0, Y_BAL + 0.39, { z: 1.2, prio: 3, extra: PANTALLA });
  const antes = rotulo(tl, ' ', -3.75, Y_BAL + 0.35, { prio: 2, alto: 0.96 });
  const titulo = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_FUERTE });
  const menos = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_ROJO });
  const igualT = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_OK });
  const base = bal.arriba;
  const mz = matraz(tl, 0, base, { escala: ESC, liquido: '#E6D48A' });
  const boca = base + 2.8 * ESC;

  // vasito (o cápsula) con el segundo reactivo, que se vacía al empezar
  const vasito = new THREE.Group(); vasito.position.set(0.3, base + 1.35, 0.15); tl.raiz.add(vasito);
  vasoPrecipitado(tl, { r: 0.22, alto: 0.52, y: -0.05, padre: vasito, rayas: false });
  const polvo = nube(tl, 14, tl.mat({ color: '#FFFFFF', roughness: 0.6 }));
  const chorro = nube(tl, 14, tl.mat({ color: '#6FB4EC', roughness: 0.15, transparent: true, opacity: 0.85 }));
  const burbujas = burbujasDe(tl, { n: 34, radio: 1.15, r: 0.065, puntos: 8 }); // CO₂: solo mientras se produce
  const solido = nube(tl, 46, tl.mat({ color: '#F6F4EE', roughness: 0.9 }));
  // virutilla de acero: anillos enredados sobre una cápsula
  const metal = tl.mat({ color: '#9AA3B0', metalness: 0.55, roughness: 0.45 });
  const virutilla = new THREE.Group(); virutilla.position.set(0, base + 0.12, 0); tl.raiz.add(virutilla);
  tl.malla(tl.guardar(torno([[0, 0], [0.4, 0], [0.86, 0.1], [0.98, 0.24], [1, 0.25], [0.95, 0.27], [0.82, 0.15], [0.38, 0.06], [0, 0.06]])), tl.mat({ color: '#F1F0EC', roughness: 0.45 }), 0, 0, 0, virutilla);
  tl.malla(tl.guardar(juntar(Array.from({ length: 30 }, (_, i) => [new THREE.TorusGeometry(0.2 + azar(i, 3) * 0.14, 0.024, 5, 22), [(azar(i, 1) - 0.5) * 1.2, 0.3 + azar(i, 2) * 0.42, (azar(i, 4) - 0.5) * 0.7], [azar(i, 5) * 6, azar(i, 6) * 6, azar(i, 7) * 6]]))), metal, 0, 0, 0, virutilla);
  const chispas = nube(tl, 16, tl.mat({ color: '#FFB020', emissive: new THREE.Color('#FF8800'), emissiveIntensity: 1 }));

  // las moléculas de gas que salen o entran
  const gas = new THREE.Group(); tl.raiz.add(gas);
  const co2 = [0, 1, 2].map(() => { const m = molecula('co2', 0.5); gas.add(m); return m; });
  const o2 = [0, 1, 2, 3, 4, 5].map(() => { const m = molecula('o2', 0.5); gas.add(m); return m; });
  // el óxido que se forma: cada 3 O₂ dan 2 Fe₂O₃
  const oxidos = [0, 1, 2, 3].map((j) => { const m = molecula('fe2o3', 0.4); m.position.set((j % 2 ? 0.72 : -0.72), base + 0.7 + Math.floor(j / 2) * 0.66, 0.5); tl.raiz.add(m); return m; });

  // campana sin aire (balanza dentro)
  const campana = new THREE.Group(); tl.raiz.add(campana);
  const vc = tl.guardar(vidrio()); vc.opacity = 0.12;
  tl.malla(tl.guardar(torno([[2.62, 0], [2.62, 0.1], [2.47, 0.14], [2.45, 0.3], [2.45, 4.3], [2.38, 4.62], [2.15, 4.88], [1.6, 5.1], [0.9, 5.2], [0.22, 5.22], [0.16, 5.3], [0.28, 5.42], [0.26, 5.56], [0, 5.62]])), vc, 0, Y_BAL + 0.02, 0, campana).renderOrder = 6;
  const lCampana = rotulo(tl, 'Campana sin aire', 3.5, 2.4, { prio: 1, padre: campana });

  // borde del sistema (línea de trazos) y recuento de átomos
  const borde = new THREE.Group(); tl.raiz.add(borde);
  const trazos = Array.from({ length: 90 }, () => new THREE.Object3D()), lineaB = copias(tl.guardar, new THREE.CylinderGeometry(1, 1, 1, 6), tl.basico({ color: '#1E6BFF', transparent: true, opacity: 0.55 }), 90, borde);
  const AJ = 2.05;
  function ponerBorde(y1) {
    const y0 = base - 0.08, lados = [[v3(-AJ, y0, 0), v3(AJ, y0, 0)], [v3(AJ, y0, 0), v3(AJ, y1, 0)], [v3(AJ, y1, 0), v3(-AJ, y1, 0)], [v3(-AJ, y1, 0), v3(-AJ, y0, 0)]];
    let n = 0;
    for (const [a, b] of lados) {
      const largo = a.distanceTo(b), pasos = Math.max(1, Math.round(largo / 0.32)), d = b.clone().sub(a).normalize();
      for (let i = 0; i < pasos && n < trazos.length; i++, n++) {
        const p = a.clone().addScaledVector(d, (largo * (i + 0.22)) / pasos), q = a.clone().addScaledVector(d, (largo * (i + 0.72)) / pasos);
        const m = trazos[n]; m.visible = true;
        m.position.copy(p).add(q).multiplyScalar(0.5); m.scale.set(0.025, p.distanceTo(q), 0.025);
        m.quaternion.setFromUnitVectors(v3(0, 1, 0), d);
      }
    }
    for (; n < trazos.length; n++) trazos[n].visible = false;
    lineaB.seguir(trazos);
    lSistema.position.set(-AJ, y1 + 0.28, 0);
  }
  const lSistema = rotulo(tl, 'Sistema', -AJ, 2.6, { lado: 'izq', prio: 1 });
  const lDentro = rotulo(tl, ' ', -3.65, -0.45, { prio: 2, alto: 1.3 });
  const lFuera = rotulo(tl, ' ', 3.65, -0.45, { prio: 2, alto: 1.3 });

  // termómetro dentro del matraz, con el bulbo en el líquido y apoyado en la pared
  const termo = new THREE.Group(); tl.raiz.add(termo);
  const xT = 2.45;
  const tubo = termometro(tl, { x: 1.12, y: base + 0.16, z: -0.25, r: 0.085, alto: 2.15, padre: termo }); tubo.g.rotation.z = 0.4;
  const lTemp = rotulo(tl, '20 °C', xT + 0.1, base + 2.4, { padre: termo, prio: 2 });

  /* ---------- panel y barra ---------- */
  const rep = reproductor({ pasos: [{ t: 'Pesar antes', dur: 1.2 }, { t: 'Reaccionar', dur: 5 }, { t: 'Pesar después', dur: 1.2 }], accion: { texto: 'Hacer reaccionar', icono: IC.play } });
  const car = carrusel(app, {
    etiqueta: 'Reacción', valor: op.reaccion, unidad: 'reacciones', alCambiar: (id) => { op.reaccion = id; if (!admite(id, op.recipiente)) op.recipiente = 'abierto'; cambiar(); },
    items: Object.values(REACCIONES).map((r) => ({ id: r.id, t: r.nombre, sub: txEcuacion(r.ec), mini: miniAtomos(MINI[r.id]) })),
  });
  const segR = segmentado(RECIPIENTES.map((r) => [r, r === 'abierto' ? 'Abierto' : NOMBRE_REC[r]]), op.recipiente, (v) => { op.recipiente = v; cambiar(); });
  const segP = segmentado([['sube', 'Sube'], ['baja', 'Baja'], ['igual', 'Igual']], null, (v) => { pred = v; });
  const desl = deslizador({ etiqueta: 'Hierro que arde', min: 0, max: 100, paso: 10, valor: 100, texto: (v) => `${v} %`, alCambiar: (v) => { op.fraccion = v / 100; cambiar(false); } });
  const capas = menuCapas(app, [
    { id: 'atomos', t: 'Átomos dentro y fuera', v: op.atomos, alCambiar: (v) => { op.atomos = v; } },
    { id: 'termo', t: 'Termómetro', v: op.termo, alCambiar: (v) => { op.termo = v; } },
    { id: 'vacio', t: 'Balanza en campana sin aire', v: op.vacio, alCambiar: (v) => { op.vacio = v; rep.reiniciar(); } },
  ]);
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const detalle = h('p', { class: 'ptxt' }), ecu = h('p', { class: 'ptxt suave' });
  const tabla = h('tbody');
  const empuje = h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Ver más: el globo y el aire'),
    texto(`La balanza marca el peso <b>menos el empuje del aire</b>. El globo inflado desplaza ${cifra(gasDe('bicarbonato', 1.5).litros)} L de aire (${cifra(gasDe('bicarbonato', 1.5).empuje)} g): por eso marca menos aunque no salió nada. En una campana sin aire la lectura vuelve a la inicial (es una idealización: ahí el globo se inflaría mucho más).`, 'suave'));
  app.panel.append(
    texto('¿La masa cambia cuando ocurre una reacción? Elija reacción y recipiente, <b>prediga</b> en la barra y haga reaccionar.'),
    h('div', { 'data-dock': '' }, car),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Recipiente'), segR),
    h('div', { 'data-dock': '', 'data-junto': '' }, h('span', { class: 'dk-t' }, 'Predigo'), segP),
    desl, h('div', { 'data-dock': '' }, rep), h('div', { 'data-dock': '' }, capas),
    estado, seccion('Lo que se pone', detalle, ecu), seccion('Átomos (modelo)', h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Elemento'), h('th', {}, 'Dentro'), h('th', {}, 'Fuera'), h('th', {}, 'Total'))), tabla))),
    empuje,
    h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      boton('Balancear ecuaciones ›', () => app.irModo('reacciones', null)), boton('La balanza de Lavoisier ›', () => app.irModo('modelos', 'leyes'))),
    texto('Masas de ejemplo. Los átomos dibujados muestran la proporción, no la cantidad real. La energía que sale o entra como calor equivale a una masa de unos 10⁻¹¹ g por kJ: no se puede pesar.', 'suave'));

  let tablaAntes = '', listo = false;
  function cambiar(reiniciarTodo = true) {
    car.poner(op.reaccion); segR.poner(op.recipiente);
    if (reiniciarTodo) { pred = null; segP.poner(null); }
    rep.reiniciar(); listo = false; fin.ocultar();
    preparar();
  }
  function preparar() {
    const herr = op.reaccion === 'herrumbre';
    desl.style.display = herr ? '' : 'none';
    segR.querySelector('[data-v="globo"]').disabled = !admite(op.reaccion, 'globo');
    detalle.innerHTML = DETALLE[op.reaccion];
    ecu.textContent = txEcuacion(REACCIONES[op.reaccion].ec);
    mz.matL.color.set(op.reaccion === 'precipitado' ? '#CFE6F7' : '#E6D48A');
    fin.decir('<b>Prediga</b>: la masa, ¿sube, baja o queda igual? Después haga reaccionar.');
  }
  preparar();
  if (pre?.dice) fin.decir(`<b>Mejora:</b> ${pre.dice} Haga reaccionar y compare.`);

  const L = (k) => lectura({ reaccion: op.reaccion, recipiente: op.recipiente, k, fraccion: op.fraccion, vacio: op.vacio, decimales });
  const atomosTx = (o) => {
    const l = Object.entries(o).filter(([, n]) => n > 0).map(([s, n]) => `${s} ${n}`);
    if (!l.length) return '—';
    const corte = Math.ceil(l.length / 2);
    return [l.slice(0, corte), l.slice(corte)].filter((x) => x.length).map((x) => x.join(' · ')).join('\n');
  };
  let kVisto = 0;
  app.extra.vida = {
    reaccion: () => op.reaccion, recipiente: () => op.recipiente, fraccion: () => op.fraccion, vacio: () => op.vacio, prediccion: () => pred, decimales: () => decimales,
    t: () => rep.estado().t, k: () => kVisto, lectura: () => L(kVisto).lectura, inicial: () => L(0).lectura,
    veredicto: () => veredicto(L(0).lectura, L(kVisto).lectura).estado, fuera: () => L(kVisto).fuera, dentro: () => L(kVisto).dentro,
  };

  const yLiq = base + 0.08 * ESC, hLiq = 0.75 * ESC;
  const COLOR_METAL = new THREE.Color('#9AA3B0'), COLOR_OXIDO = new THREE.Color('#9A4A2E');
  const paso = (a, b, s) => v3(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, a.z + (b.z - a.z) * s);
  // camino de una molécula: a → b (mitad del viaje) → c
  const via = (a, b, c, s) => (s <= 0.5 ? paso(a, b, enTramo(s, 0, 0.5)) : paso(b, c, enTramo(s, 0.5, 1)));
  const enBoca = v3(0, boca + 0.15, 0);
  const cruza = crearCruce();

  return {
    caja: () => caja,
    actualizar(dt, t) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const k = e.nuevo ? 0 : e.fin || e.paso > 1 ? 1 : e.paso === 1 ? e.k : 0;
      kVisto = k;
      const r = L(k), r0 = L(0), rf = L(1);
      const R = op.reaccion, rec = op.recipiente, herr = R === 'herrumbre';
      const avance = rf.avance; // cuánto del reactivo llega a reaccionar

      // montaje
      const inflado = rec === 'globo' ? enTramo(k, 0.15, 0.95) : 0;
      mz.poner(rec, inflado);
      mz.liq.visible = !herr;
      vasito.visible = !herr;
      vasito.rotation.z = 2.1 * enTramo(k, 0, 0.18);
      virutilla.visible = herr;
      metal.color.copy(COLOR_METAL).lerp(COLOR_OXIDO, herr ? k * avance : 0);
      const arde = herr && k > 0.02 && k < 0.98 && avance > 0;
      metal.emissive.set(arde ? '#C8561F' : '#000000');
      metal.emissiveIntensity = arde ? 0.7 + 0.2 * Math.sin(t * 9) : 0;
      chispas.poner((i) => (arde ? [(azar(i, 21) - 0.5) * 1.4, base + 0.45 + ((t * 0.9 + azar(i, 22)) % 1) * 1.2, (azar(i, 23) - 0.5) * 0.5, 0.045] : null));

      // lo que cae del vasito
      const cae = enTramo(k, 0.06, 0.28);
      polvo.poner((i) => {
        if (R !== 'bicarbonato' || k >= 0.5) return null;
        const a = v3(0.3 + (azar(i, 1) - 0.5) * 0.24, base + 1.42 + azar(i, 2) * 0.14, 0.15);
        const b = v3((azar(i, 3) - 0.5) * 1.2, yLiq + azar(i, 4) * 0.3, (azar(i, 5) - 0.5) * 0.6);
        const p = paso(a, b, cae);
        return [p.x, p.y, p.z, 0.07 * (1 - enTramo(k, 0.3, 0.5))];
      });
      chorro.poner((i) => {
        if (R !== 'precipitado' || k >= 0.35) return null;
        const s = Math.min(1, Math.max(0, k * 4.2 - i * 0.03));
        const a = v3(0.25, base + 1.45, 0.15), b = v3((azar(i, 3) - 0.5) * 0.7, yLiq + 0.3, (azar(i, 5) - 0.5) * 0.4);
        const p = paso(a, b, s);
        return [p.x, p.y, p.z, s > 0 && s < 1 ? 0.07 : 0.001];
      });
      if (e.andando) { // solo la reacción que libera CO₂ burbujea; el precipitado cae en silencio, con un crujido leve al formarse
        if (R === 'bicarbonato' && k < 0.98) sonido.mantener('burbujas', 0.8 * enTramo(k, 0.08, 0.22) * (1 - enTramo(k, 0.8, 0.98)));
        if (arde) sonido.mantener('llama', 0.35);
      }
      if (cruza('solido', e.paso + e.k, 1.25) && R === 'precipitado') sonido.tocar('cristal');
      burbujas.poner(t, yLiq + 0.02, yLiq + hLiq + 0.04, R === 'bicarbonato' ? enTramo(k, 0.08, 0.22) * (1 - enTramo(k, 0.8, 0.98)) : 0);
      solido.poner((i) => {
        if (R !== 'precipitado' || k <= 0.1 + azar(i, 11) * 0.6) return null;
        const baja = enTramo(k, 0.4, 0.98);
        const y = yLiq + azar(i, 12) * hLiq * (1 - baja) + baja * azar(i, 13) * 0.18;
        return [(azar(i, 14) - 0.5) * 2.2, y, (azar(i, 15) - 0.5) * 1, 0.085];
      });

      // moléculas de gas
      co2.forEach((m, i) => {
        const s = R === 'bicarbonato' ? Math.min(1, Math.max(0, (k - i * 0.28) / 0.44)) : 0;
        m.visible = s > 0.001;
        if (!m.visible) return;
        const ini = v3((i - 1) * 0.45, yLiq + 0.45, 0.1);
        const fin_ = rec === 'abierto' ? v3([2.9, 3.6, 3.1][i], [0.75, 1.55, 2.35][i], 0.2)
          : rec === 'tapon' ? v3([-0.4, 0.42, 0][i], base + [1.4, 1.75, 2.15][i], 0.25)
            : v3([-0.42, 0.42, 0][i], boca + [0.55, 0.75, 1.3][i], 0.35);
        const medio = rec === 'tapon' ? v3((i - 1) * 0.3, base + 1.2, 0.2) : enBoca;
        m.position.copy(via(ini, medio, fin_, s));
        const cerca = rec === 'tapon' ? 0 : 1 - Math.min(1, Math.abs(s - 0.5) * 4);
        m.rotation.z = (i - 1) * 0.5 + cerca * (Math.PI / 2 - (i - 1) * 0.5) + Math.sin(t * 1.3 + i) * 0.08;
      });
      const cuantasO2 = herr ? rf.unidades * 3 : 0;
      o2.forEach((m, i) => {
        const grupo3 = Math.floor(i / 3); // los tres O₂ de un grupo se convierten juntos en óxido
        m.visible = i < cuantasO2 && k < 0.69 + grupo3 * 0.21;
        if (!m.visible) return;
        const s = enTramo(k, i * 0.07, 0.55 + i * 0.07);
        // al final quedan en dos filas, para que se cuenten
        const meta = v3((i % 3 - 1) * 0.74 + (i < 3 ? -0.12 : 0.12), base + 0.72 + Math.floor(i / 3) * 0.55, 0.45);
        const ini = rec === 'abierto' ? v3((i % 2 ? 1 : -1) * (2.75 + (i % 3) * 0.3), 0.75 + Math.floor(i / 2) * 0.72, 0.2)
          : v3((i % 3 - 1) * 0.42, base + 1.35 + Math.floor(i / 3) * 0.55, 0.3);
        const medio = rec === 'abierto' ? enBoca : v3((ini.x + meta.x) / 2, (ini.y + meta.y) / 2, 0.3);
        m.position.copy(via(ini, medio, meta, s));
        m.rotation.z = (1 - s) * (i * 0.9 + Math.sin(t + i) * 0.25) + (rec === 'abierto' ? (1 - Math.min(1, Math.abs(s - 0.5) * 4)) * 1.57 : 0);
      });

      oxidos.forEach((m, j) => { m.visible = herr && j < (cuantasO2 / 3) * 2 && k >= 0.69 + Math.floor(j / 2) * 0.21; });

      // campana, borde y recuento
      campana.visible = op.vacio;
      lCampana.visible = op.vacio;
      borde.visible = lSistema.visible = lDentro.visible = lFuera.visible = op.atomos;
      if (op.atomos) {
        ponerBorde(rec === 'globo' ? boca + 1.9 : rec === 'tapon' ? boca + 0.45 : boca + 0.1);
        escribir(tl, lDentro, `Dentro\n${atomosTx(r.dentro)}`);
        escribir(tl, lFuera, `Fuera\n${atomosTx(r.fuera)}`);
      }
      termo.visible = lTemp.visible = op.termo;
      const temp = 20 + TEMP[R] * enTramo(k, 0.05, 0.8) * (herr ? avance : 1);
      tubo.poner((temp + 10) / 120);
      escribir(tl, lTemp, `${Math.round(temp)} °C`);

      // balanza y carteles
      const d = decimales;
      escribir(tl, pantalla, `${cifra(r.lectura, d)} g`);
      escribir(tl, antes, `Al empezar\n${cifra(r0.lectura, d)} g`);
      const v = veredicto(r0.lectura, r.lectura);
      const frase = v.estado === 'conserva' ? 'La masa no cambió' : v.estado === 'error' ? 'Cambió solo 0,01 g' : v.dm < 0 ? `La balanza marca ${cifra(-v.dm, d)} g menos` : `La balanza marca ${cifra(v.dm, d)} g más`;
      titulo.visible = !e.fin; igualT.visible = e.fin && v.estado !== 'perdida' && v.estado !== 'ganancia'; menos.visible = e.fin && !igualT.visible;
      escribir(tl, titulo, `${REACCIONES[R].nombre} · ${NOMBRE_REC[rec].toLowerCase()}`);
      escribir(tl, igualT, frase); escribir(tl, menos, frase);

      // tabla de átomos
      const clave = JSON.stringify([r.dentro, r.fuera]);
      if (clave !== tablaAntes) {
        tablaAntes = clave;
        tabla.innerHTML = '';
        for (const s of Object.keys(r.dentro)) tabla.append(h('tr', {}, h('td', {}, s), h('td', {}, String(r.dentro[s])), h('td', {}, String(r.fuera[s])), h('td', {}, String(r.dentro[s] + r.fuera[s]))));
      }

      const real = v.dm < -1e-9 ? 'baja' : v.dm > 1e-9 ? 'sube' : 'igual';
      ponerTexto(estado, e.fin
        ? `${frase}.${pred ? ` Usted predijo que ${PREDICCION[pred]}: ${pred === real ? '✓ acertó' : 'no fue así'}.` : ''} ${porque(R, rec, op.vacio)}`
        : e.nuevo ? `Al empezar la balanza marca ${cifra(r0.lectura, d)} g.` : 'Los átomos se reordenan…');
      estado.hidden = false;

      if (e.fin && !listo) {
        listo = true;
        if (rec === 'tapon') fin.preguntar('tapon');
        else if (R === 'bicarbonato' && rec === 'abierto') fin.preguntar('abierto');
        else if (R === 'precipitado') fin.preguntar('precipitado');
        else fin.decir(porque(R, rec, op.vacio));
      }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    salir() { fin.quitar(); tl.salir(); },
  };
}

function porque(R, rec, vacio) {
  if (R === 'herrumbre') {
    return rec === 'abierto' ? 'Entró O₂ del aire y se unió al hierro: por eso pesa más.'
      : `En el matraz cerrado el O₂ alcanza para cerca del ${Math.round(alcanceTapado() * 100)} % del hierro y el resto queda sin arder. La masa no cambia.`;
  }
  if (R === 'precipitado') return 'No entra ni sale gas: se formó un sólido dentro del matraz.';
  if (rec === 'abierto') return 'El CO₂ salió por la boca: se fue del sistema, no desapareció.';
  if (rec === 'tapon') return 'Cerrado: los mismos átomos quedan dentro y la masa no cambia.';
  return vacio ? 'Sin aire no hay empuje: la balanza marca lo mismo que al empezar.' : 'El globo atrapó el CO₂: no salió nada. Marca menos porque el aire empuja el globo hacia arriba.';
}
