// OA 18 · Abierto o cerrado: la misma reacción en una balanza, con el matraz abierto, con tapón, con un globo o en un frasco con válvula.
// Desde la 1.7.0 es el escenario B1, «El matraz que "pierde" masa»: cantidades libres, globo y manómetro, la niebla de CO₂ que cae por el borde de la
// mesa y la lupa que cuenta los átomos de dentro y de fuera. Todo se dibuja desde el instante que pide el reproductor.
// Las cuentas del vinagre con bicarbonato están en globo_calc.js; las otras dos reacciones y los datos de siempre, en conservacion_calc.js.
import * as THREE from 'three';
import { h, seccion, segmentado, boton, interruptor, reproductor, carrusel, menuCapas, ponerTexto, panelDerecho, quitarPanelDer, menosMovimiento, IC } from '../../ui.js';
import { texto, miniAtomos } from '../comun.js';
import { cierre, cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { montar, azar, enTramo } from './reac_comun.js';
import { REACC } from './reac_datos.js';
import { cifra, txEcuacion } from './estequio_calc.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { REACCIONES, RECIPIENTES, admite, lectura, veredicto, alcanceTapado, gasDe } from './conservacion_calc.js';
import { matrazCon, CLASICO, VINAGRE, BICARB, SALTA, ECUACION } from './globo_calc.js';
import { balanza, matraz, COLOR_OK, PANTALLA } from './cons_comun.js';
import { vidrio } from './util.js';
import { vasoPrecipitado, termometro, copias, torno, juntar, manga, corcho } from '../../piezas.js';
import { temaActual } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { sonido } from '../../sonido.js';
import { crearCruce } from '../../sonido_app.js';
import { diorama, crearCapas, botonCapas } from './kit_diorama.js';
import { sonda, escala, tablero, perilla, cantidades, grande, MEDIR } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa } from './kit_lupa.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';
import { MATRAZ } from './retos_m1.js';

// “Datos de laboratorio” deja aquí el montaje que se quiere probar
export const preset = { montaje: null };

const NOMBRE_REC = { abierto: 'Matraz abierto', tapon: 'Con tapón', globo: 'Con globo', valvula: 'Con válvula' };
const DETALLE = {
  bicarbonato: (c) => `<b>${cifra(c.vinagre)} g</b> de vinagre (5 % de ácido acético) y <b>${cifra(c.bicarbonato)} g</b> de bicarbonato.`,
  herrumbre: () => '<b>2,00 g</b> de virutilla de acero que arde en el aire.',
  precipitado: () => '<b>2,22 g</b> de cloruro de calcio en 50,00 g de agua y <b>2,12 g</b> de carbonato de sodio en 50,00 g de agua.',
};
const QUE_PASA = { bicarbonato: 'Se forma un gas', herrumbre: 'Se gasta oxígeno del aire', precipitado: 'Se forma un sólido' }; // al entrar no hay ecuación a la vista
const PREDICCION = { sube: 'sube', baja: 'baja', igual: 'queda igual' };
const MINI = { bicarbonato: ['C', 'O', 'O'], herrumbre: ['Fe', 'Fe', 'O'], precipitado: ['Ca', 'C', 'O'] };
const TEMP = { bicarbonato: -2, herrumbre: 60, precipitado: 0 }; // cambios ilustrativos, en °C
const Y_BAL = -3.6, ESC = 1.1, X_MESA = 4.3;

// Regla 4: lo que pasa con cada cierre se ve en la mesa, y se explica
export const ERRORES = {
  abierto: { nombre: 'Se escapó el gas', efecto: (e) => e.montar({ cierre: 'abierto' }), seVe: 'El CO₂ rebasa la boca, cae por el borde de la mesa y la balanza baja.', explica: 'La masa no se perdió: salió del matraz con el CO₂. Cuente los átomos de fuera.', corrige: 'Cierre el matraz y repita.' },
  'tapon-salta': { nombre: 'Saltó el tapón', efecto: (e) => e.montar({ cierre: 'tapon', bicarbonato: 3, vinagre: 80 }), seVe: 'La aguja del manómetro sube, el corcho salta y la lectura cae de golpe.', explica: 'Se juntó más gas del que el corcho aguanta. Mientras estuvo puesto, la masa no cambió.', corrige: 'Ponga menos bicarbonato o use el frasco con válvula.' },
  empuje: { nombre: 'Marca menos, pero no salió nada', efecto: (e) => e.montar({ cierre: 'globo' }), seVe: 'El globo se infla y la lectura baja un poco, con todos los átomos dentro.', explica: 'El globo inflado ocupa lugar en el aire, y el aire lo empuja hacia arriba.', corrige: 'Apriete el globo sin que salga gas, o compare con el frasco con válvula.' },
};

export function escenaBalanza(app, grupo) {
  const caja = new THREE.Box3(), pista = { lupa: false, ec: false };
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40), tema = temaActual(), contraste = tema === 'contraste';
  const pre = preset.montaje; preset.montaje = null;
  const op = { reaccion: pre?.reaccion || 'bicarbonato', recipiente: pre?.recipiente || 'abierto', fraccion: 1, atomos: true, termo: !!pre?.termometro, vacio: false, apretado: false, ...CLASICO };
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
  diorama(tl, { ancho: 2 * X_MESA, fondo: 3.3, y: Y_BAL, capas: [[0.18, '#D9C3A0'], [0.36, '#8C97A8']], apoyos: [[0, 0, 1.8, 1.15], [3.15, 0.45, 0.75, 0.45]] });
  const bal = balanza(tl, 0, Y_BAL);
  const pantalla = rotulo(tl, ' ', 0, Y_BAL + 0.39, { z: 1.2, prio: 3, extra: PANTALLA });
  const antes = rotulo(tl, ' ', -3.55, Y_BAL + 0.55, { prio: 2, alto: 0.96 });
  const titulo = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_FUERTE });
  const menos = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_ROJO });
  const igualT = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_OK });
  const base = bal.arriba;
  const mz = matraz(tl, 0, base, { escala: ESC, liquido: '#E6D48A' });
  const boca = base + 2.8 * ESC;

  // el frasco de paredes gruesas, con su tapa y su llave
  const frasco = new THREE.Group(); frasco.position.set(0, base, 0); tl.raiz.add(frasco);
  const S = LIVIANO ? 22 : 32, vf = tl.guardar(vidrio()); vf.opacity = 0.26;
  tl.malla(tl.guardar(torno([[0, 0], [1.18, 0], [1.3, 0.1], [1.3, 1.85], [1.12, 2.25], [0.62, 2.5], [0.6, 2.8], [0.42, 2.8], [0.42, 2.42], [0.95, 2.1], [1.1, 1.78], [1.1, 0.2], [0, 0.16]], S)), vf, 0, 0, 0, frasco).renderOrder = 4;
  tl.malla(tl.guardar(juntar([[torno([[0, 2.62], [0.74, 2.62], [0.78, 2.68], [0.78, 3], [0.7, 3.08], [0, 3.08]], S)], [new THREE.CylinderGeometry(0.11, 0.13, 0.42, 12), [0, 3.28, 0]], [new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12), [0, 3.5, 0], [0, 0, Math.PI / 2]], [new THREE.BoxGeometry(0.66, 0.09, 0.14), [0.18, 3.72, 0]]])), tl.mat({ color: '#5B667A', metalness: 0.5, roughness: 0.4 }), 0, 0, 0, frasco);
  const enFrasco = tl.malla(tl.guardar(new THREE.CylinderGeometry(1.08, 1.08, 1, S).translate(0, 0.5, 0)), tl.mat({ color: '#E6D48A', transparent: true, opacity: 0.45, roughness: 0.06, depthWrite: false }), 0, 0.18, 0, frasco); enFrasco.renderOrder = 2;

  // vasito (o cápsula) con el segundo reactivo, que se vacía al empezar
  const vasito = new THREE.Group(); vasito.position.set(0.3, base + 1.35, 0.15); tl.raiz.add(vasito);
  vasoPrecipitado(tl, { r: 0.22, alto: 0.52, y: -0.05, padre: vasito, rayas: false });
  const granos = (n, m) => copias(tl.guardar, new THREE.IcosahedronGeometry(1, LIVIANO ? 0 : 1), m, n, tl.raiz);
  const polvo = granos(26, tl.mat({ color: '#FFFFFF', roughness: 0.6 }));
  const chorro = granos(14, tl.mat({ color: '#6FB4EC', roughness: 0.15, transparent: true, opacity: 0.85 }));
  const solido = granos(46, tl.mat({ color: '#F6F4EE', roughness: 0.9 }));
  const burbujas = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 20 : 34, ancho: 0.95, alto: 0.8, r: 0.07, y: base + 0.1 });
  // virutilla de acero: anillos enredados sobre una cápsula
  const metal = tl.mat({ color: '#9AA3B0', metalness: 0.55, roughness: 0.45 });
  const virutilla = new THREE.Group(); virutilla.position.set(0, base + 0.12, 0); tl.raiz.add(virutilla);
  tl.malla(tl.guardar(torno([[0, 0], [0.4, 0], [0.86, 0.1], [0.98, 0.24], [1, 0.25], [0.95, 0.27], [0.82, 0.15], [0.38, 0.06], [0, 0.06]], S)), tl.mat({ color: '#F1F0EC', roughness: 0.45 }), 0, 0, 0, virutilla);
  tl.malla(tl.guardar(juntar(Array.from({ length: 30 }, (_, i) => [new THREE.TorusGeometry(0.2 + azar(i, 3) * 0.14, 0.024, 4, LIVIANO ? 12 : 18), [(azar(i, 1) - 0.5) * 1.2, 0.3 + azar(i, 2) * 0.42, (azar(i, 4) - 0.5) * 0.7], [azar(i, 5) * 6, azar(i, 6) * 6, azar(i, 7) * 6]]))), metal, 0, 0, 0, virutilla);
  const chispas = granos(16, tl.mat({ color: '#FFB020', emissive: new THREE.Color('#FF8800'), emissiveIntensity: 1 }));

  // el corcho que salta: sube, cae y queda sobre el plato (sigue pesando)
  const suelto = corcho(tl, 1.45 * 0.3, tl.raiz); suelto.scale.setScalar(ESC); suelto.visible = false;
  // el CO₂ que rebasa: baja junto al vidrio, corre por la mesa y cae por el borde. Es más denso que el aire
  const RUTA = [[0, 0, boca - 0.12, 0.16], [0.1, 0.4, boca + 0.2, 0.24], [0.3, 1.05, boca - 1.15, 0.3], [0.44, 1.75, Y_BAL + 1, 0.34], [0.56, 2.35, Y_BAL + 0.3, 0.42], [0.86, X_MESA + 0.1, Y_BAL + 0.24, 0.5], [1, X_MESA + 0.55, Y_BAL - 0.95, 0.42]];
  const niebla = emisor(tl, { forma: 'humo', max: LIVIANO ? 60 : 120, semilla: 12, borde: contraste, tono: contraste ? '#FFFFFF' : tema === 'noche' || tema === 'pizarra' ? '#D3E2F4' : '#86A3C4',
    camino(o, f) {
      let i = 1; while (i < RUTA.length - 1 && f > RUTA[i][0]) i++;
      const [a, x0, y0, r0] = RUTA[i - 1], [b, x1, y1, r1] = RUTA[i], s = Math.min(1, (f - a) / (b - a)), lado = o.va > Math.PI ? 1 : -1;
      return [lado * (x0 + (x1 - x0) * s), y0 + (y1 - y0) * s + 0.05 * Math.sin(o.va * 3 + f * 9), 0.2 + (0.25 + o.z * 1.5) * Math.min(1, f * 1.6), (r0 + (r1 - r0) * s) * (0.95 + 0.45 * o.t), (contraste ? 0.7 : 0.42) * Math.min(1, f * 9) * Math.min(1, (1 - f) * 6)];
    } });

  // campana sin aire (balanza dentro)
  const campana = new THREE.Group(); tl.raiz.add(campana);
  const vc = tl.guardar(vidrio()); vc.opacity = 0.12;
  tl.malla(tl.guardar(torno([[2.62, 0], [2.62, 0.1], [2.47, 0.14], [2.45, 0.3], [2.45, 4.3], [2.38, 4.62], [2.15, 4.88], [1.6, 5.1], [0.9, 5.2], [0.22, 5.22], [0.16, 5.3], [0.28, 5.42], [0.26, 5.56], [0, 5.62]], S)), vc, 0, Y_BAL + 0.02, 0, campana).renderOrder = 6;
  const lCampana = rotulo(tl, 'Campana sin aire', 3.5, 2.4, { prio: 1, padre: campana });

  // borde del sistema (línea de trazos) y recuento de átomos
  const borde = new THREE.Group(); tl.raiz.add(borde);
  const trazos = Array.from({ length: 90 }, () => new THREE.Object3D()), lineaB = copias(tl.guardar, new THREE.CylinderGeometry(1, 1, 1, 6), tl.basico({ color: '#1E6BFF', transparent: true, opacity: 0.55 }), 90, borde);
  const AJ = 2.05;
  let bordeEn = null;
  function ponerBorde(y1) {
    if (Math.abs(y1 - (bordeEn ?? 99)) < 1e-4) return; bordeEn = y1;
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

  /* ---------- medidores ---------- */
  const limP = { sobre: 1.05, peligro: SALTA }, palP = { bien: 'Igual al aire', cuidado: 'Sube', peligro: 'El corcho salta' };
  const oculto = (o) => { const m = escala(tl, { alto: 0.01, ...o }); m.g.visible = false; return m; }; // la pantalla y el globo ya se ven: aquí solo hace falta su número
  const mMasa = oculto({ nombre: 'Masa en la balanza', unidad: 'g', min: 0, max: 250, d: decimales });
  const mGlobo = oculto({ nombre: 'Volumen del globo', unidad: 'L', min: 0, max: 1.5, d: 2 });
  const mPres = sonda(tl, { que: 'presion', nombre: 'Presión dentro', limite: limP, palabras: palP, x: 3.15, y: Y_BAL, z: 0.45, escala: 0.78 });
  const medidores = [mMasa, mGlobo, mPres];
  const tMan = tl.cartel('Manómetro', 0.4, 3.15, Y_BAL + 1.72, 0.6), tGas = tl.cartel('CO₂: baja, es más\ndenso que el aire', 0.74, -3.3, -1.95, 0.6);
  const manguera = tl.malla(tl.guardar(manga([[0.02, boca + 0.2, 0], [0.4, boca + 0.72, 0.1], [1.7, boca + 0.1, 0.3], [2.5, -1.7, 0.4], [3.15, Y_BAL + 1.2, 0.42]], 0.055, 6, 18)), tl.mat({ color: '#3C4452', roughness: 0.7 }));

  /* ---------- lupa, letreros y encuadre ---------- */
  const L3 = lupa(tl, { r: 3, desde: [0, base + 1, 0.9], caras: LIVIANO ? [8, 6, 8, 5] : [13, 9, 11, 7] });
  const tLupa = tl.cartel('Lo que pasa en el matraz', 0.46, 0, 0, 0), tCuenta = tl.cartel('Total de átomos', 0.46, 0, 0, 0), tEc = tl.cartel(ECUACION, 0.5, 0, 0, 0);
  for (const s of [tMan, tGas, tLupa, tCuenta, tEc]) { const n = s.userData.lineas || 1; s.userData.minPx = 22.6 * n; s.userData.agranda = 2.6; }
  let alta = null, baja = false, lado = false, soloLupa = false, yTit = 3.2, puesto = '';
  function medirCaja() {
    const l = pista.lupa, a = !!alta, y = yTit + 0.5, ly = L3.g.position.y, bajo = baja ? 0.5 : 0;
    if (soloLupa) caja.copy(a ? cajaDe(-3.4, ly - 3.5, 3.4, ly + 3.6, 0.6) : cajaDe(5.2, -4.2 - bajo, 11.9, 4, 0.6));
    else if (a) caja.copy(cajaDe(-4.5, l ? -5.3 : -4.75, 4.5, l ? ly + 3.55 : y, 1.2));
    else caja.copy(cajaDe(-5.1, -4.6 - (l ? bajo : 0), l ? 11.9 : 5.1, Math.max(y, l ? 4 : 0), 1));
    return caja;
  }
  function colocar() {
    const a = esAlta(app), g = op.reaccion === 'bicarbonato' && op.recipiente === 'globo' ? L(1).macro.infla : 0, y = Math.max(op.vacio ? 3.2 : op.recipiente === 'valvula' ? base + 5.1 : boca + 1.5, boca + ESC * (0.17 + 1.96 * g) + 0.62); // el título, cerca de lo que nombra
    // de pie, con la lupa a la vista, el número grande ya dice cuánto cambió: el título se va y la lupa baja hasta el montaje
    const rec = op.recipiente, tapa = rec === 'globo' && g ? y - 0.45 : rec === 'valvula' ? base + 3.95 : rec === 'abierto' ? boca + 0.1 : boca + 0.5, b = !a && esBaja(app), n = b && !!document.querySelector('.panel-der:not(.oculto, .plegado), #hojaAtomos:not([hidden]), #panel:not(.oculto, .plegado)'), clave = [a, b, n, y.toFixed(1), a && pista.lupa ? tapa.toFixed(1) : ''].join();
    if (clave === puesto) return;
    const primera = alta === null; puesto = clave; alta = a; baja = b; yTit = y; if (n !== lado) { lado = n; verCapas(); } // acostado y con una hoja al lado no caben las dos líneas largas: están en «Leer»
    for (const s of [titulo, menos, igualT]) s.position.y = y;
    const lx = a ? 0 : 8.5, ly = a ? tapa + 4.05 : 0.1, abajo = ly - (a ? 2.75 : 3.1);
    L3.mover(lx, ly, a ? 0.92 : 1); L3.g.position.z = 1.2;
    antes.position.x = a ? -3.1 : -3.55; tGas.position.x = a ? -3.75 : -3.3; lDentro.position.set(a ? -3.6 : -3.65, a ? 0.1 : -0.45, 0.5); lFuera.position.set(a ? 3.4 : 3.65, a ? 0.1 : -0.45, 0.5);
    tLupa.position.set(lx, ly + 3.4, 1.2); tCuenta.position.set(b ? lx + 0.8 : lx, a ? ly + 3.1 : abajo - 0.3, 1.2); tEc.position.set(b ? lx + 1.7 : lx, abajo - (a ? 0.28 : b ? 1.3 : 0.85), 1.2);
    medirCaja(); if (!primera) app.cambiarEncuadre(caja);
  }

  /* ---------- panel y barra ---------- */
  const rep = reproductor({ pasos: [{ t: 'Pesar antes', dur: 1.2 }, { t: 'Reaccionar', dur: 5 }, { t: 'Pesar después', dur: 1.2 }], accion: { texto: 'Hacer reaccionar', icono: IC.play } });
  const car = carrusel(app, {
    etiqueta: 'Reacción', valor: op.reaccion, unidad: 'reacciones', alCambiar: (id) => { op.reaccion = id; if (!admite(id, op.recipiente) || op.recipiente === 'valvula') op.recipiente = 'abierto'; cambiar(); capas.avanzar(1); },
    items: Object.values(REACCIONES).map((r) => ({ id: r.id, t: r.nombre, sub: QUE_PASA[r.id], mini: miniAtomos(MINI[r.id]) })),
  });
  const segR = segmentado([...RECIPIENTES, 'valvula'].map((r) => [r, r === 'abierto' ? 'Abierto' : NOMBRE_REC[r]]), op.recipiente, (v) => { op.recipiente = v; cambiar(); capas.avanzar(1); });
  const segP = segmentado([['sube', 'Sube'], ['baja', 'Baja'], ['igual', 'Igual']], null, (v) => { pred = v; });
  const desl = deslizador({ etiqueta: 'Hierro que arde', min: 0, max: 100, paso: 10, valor: 100, texto: (v) => `${v} %`, alCambiar: (v) => { op.fraccion = v / 100; cambiar(false); } });
  // si ya había reaccionado, queda a la vista el resultado nuevo: así se compara moviendo las cantidades
  const cantidad = (cual, v) => { op[cual] = v; const f = rep.estado().fin; if (!f) rep.reiniciar(); listo = false; preparar(); colocar(); capas.avanzar(1); };
  const kpV = perilla({ etiqueta: 'Vinagre', min: VINAGRE[0], max: VINAGRE[1], paso: VINAGRE[2], valor: op.vinagre, texto: (v) => `${v} g`, menos: 'Menos vinagre', mas: 'Más vinagre', alCambiar: (v) => cantidad('vinagre', v) });
  const kpB = perilla({ etiqueta: 'Bicarbonato', min: BICARB[0], max: BICARB[1], paso: BICARB[2], valor: op.bicarbonato, texto: (v) => `${cifra(v, 1)} g`, menos: 'Menos bicarbonato', mas: 'Más bicarbonato', alCambiar: (v) => cantidad('bicarbonato', v) });
  const C = cantidades([kpV, kpB], 'Recipiente y cantidades', ['Recipiente', segR]);
  const bAp = interruptor('Apretar el globo', false, (v) => { op.apretado = v; listo = false; colocar(); }, 'El gas vuelve al matraz: no sale nada, pero el globo ya no ocupa lugar en el aire');
  const capasM = menuCapas(app, [
    { id: 'atomos', t: 'Átomos dentro y fuera', v: op.atomos, alCambiar: (v) => { op.atomos = v; } },
    { id: 'termo', t: 'Termómetro', v: op.termo, alCambiar: (v) => { op.termo = v; } },
    { id: 'vacio', t: 'Balanza en campana sin aire', v: op.vacio, alCambiar: (v) => { op.vacio = v; rep.reiniciar(); colocar(); } },
  ]);
  const estado = h('p', { class: 'nota-estado' }); // sin role: la frase de la escena ya lo cuenta
  const detalle = h('p', { class: 'ptxt' }), ecu = h('p', { class: 'ptxt km-ec' }), sobra = h('p', { class: 'ptxt suave' });
  const tabla = h('tbody');
  const empuje = h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Ver más: el globo y el aire'),
    texto(`La balanza marca el peso <b>menos el empuje del aire</b>. El globo inflado desplaza ${cifra(gasDe('bicarbonato', 1.5).litros)} L de aire (${cifra(gasDe('bicarbonato', 1.5).empuje)} g): por eso marca menos aunque no salió nada. En una campana sin aire la lectura vuelve a la inicial (es una idealización: ahí el globo se inflaría mucho más).`, 'suave'));
  const capas = crearCapas({ alCambiar(v) { const fue = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; verCapas(); if (fue !== v.lupa && alta !== null) app.cambiarEncuadre(medirCaja()); } });
  const verCapas = () => { L3.ver(pista.lupa); tLupa.visible = pista.lupa && !alta; tCuenta.visible = pista.lupa && !lado; tEc.visible = pista.ec && !lado; ecu.hidden = !pista.ec; };
  const casaM = h('div', { class: 'consigna km-casa' }), tab = tablero(medidores, 'Modelo: el corcho salta a las 3 atm y todo el CO₂ sale del líquido.'), notaCasa = h('div'), casaAp = h('div', { 'data-dock': '' }, bAp), casaCar = h('div', { 'data-dock': '' }, car), num = grande(app, 'Masa en la balanza');
  casaM.append(tab); app.centro.append(casaM);
  const esc = { errores: ERRORES, montar: (m) => dejar(m), foto: () => ({ cierre: op.recipiente, masa: mMasa.valor, presion: mPres.valor, globo: mGlobo.valor, corcho: suelto.visible, niebla: +fuerzaNiebla.toFixed(2) }) }, nota = notaDeError(esc);
  notaCasa.append(nota.el);
  app.panel.append(
    texto('¿La masa cambia cuando ocurre una reacción? Elija reacción y recipiente, <b>prediga</b> en la barra y haga reaccionar.'),
    casaCar, casaAp,
    h('div', { 'data-dock': '', 'data-junto': '' }, h('span', { class: 'dk-t' }, 'Predigo'), segP),
    desl, h('div', { 'data-dock': '', class: 'dk-primero' }, rep), h('div', { 'data-dock': '' }, capasM), botonCapas(capas, 'la balanza'),
    estado, notaCasa, seccion('Lo que se pone', detalle, sobra, ecu), seccion('Átomos (modelo)', h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Elemento'), h('th', {}, 'Dentro'), h('th', {}, 'Fuera'), h('th', {}, 'Total'))), tabla))),
    empuje,
    texto('<b>Cuidado:</b> no tape esta mezcla en la vida real. El gas junta presión y el envase puede romperse o lanzar la tapa. El frasco con válvula está hecho para aguantar.'),
    h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      boton('Balancear ecuaciones ›', () => app.irModo('reacciones', null)), boton('La balanza de Lavoisier ›', () => app.irModo('modelos', 'leyes'))),
    texto('Masas de ejemplo. El CO₂ no se ve: aquí se dibuja como niebla. Los átomos dibujados muestran la proporción, no la cantidad real. La energía que sale o entra como calor equivale a una masa de unos 10⁻¹¹ g por kJ: no se puede pesar.', 'suave'));

  let tablaAntes = '', listo = false, fuerzaNiebla = 0, trasFin = 0, tTramo = -1, kVisto = 0, hechos = 0;
  { const t0 = rep.tramo; rep.tramo = (...a) => { t0(...a); tTramo = rep.estado().t; }; } // en calma, «Pesar antes» del Modo docente muestra el antes
  function cambiar(reiniciarTodo = true) {
    car.poner(op.reaccion); segR.poner(op.recipiente);
    if (reiniciarTodo) { pred = null; segP.poner(null); }
    if (op.recipiente !== 'globo') { op.apretado = false; bAp.poner(false); }
    rep.reiniciar(); listo = false; fin.ocultar();
    preparar(); colocar();
  }
  // deja la mesa como la pide un reto o un error, ya con el resultado a la vista
  function dejar(m) { op.reaccion = 'bicarbonato'; op.recipiente = m.cierre; for (const k of ['vinagre', 'bicarbonato']) op[k] = m[k] ?? CLASICO[k]; kpV.poner(op.vinagre); kpB.poner(op.bicarbonato); cambiar(); op.apretado = !!m.apretado; bAp.poner(op.apretado); colocar(); rep.fijar(1e6); capas.avanzar(2); app.despertar(); }
  function preparar() {
    const herr = op.reaccion === 'herrumbre', vin = op.reaccion === 'bicarbonato';
    desl.style.display = herr ? '' : 'none'; C.ver(vin); bAp.hidden = !(vin && op.recipiente === 'globo'); casaAp.style.display = bAp.hidden ? 'none' : ''; // sin globo no hay nada que apretar
   
    segR.querySelector('[data-v="globo"]').disabled = !admite(op.reaccion, 'globo');
    segR.querySelector('[data-v="valvula"]').disabled = !vin;
    detalle.innerHTML = DETALLE[op.reaccion](op);
    const ec = vin ? ECUACION : txEcuacion(REACCIONES[op.reaccion].ec); ponerTexto(ecu, ec); tl.escribir(tEc, ec);
    ponerTexto(sobra, vin ? L(1).simbolos.sobra : ''); sobra.hidden = !sobra.textContent;
    mz.matL.color.set(op.reaccion === 'precipitado' ? '#CFE6F7' : '#E6D48A');
    fin.decir('<b>Prediga</b>:<span class="cel-no"> la masa,</span> ¿sube, baja o queda igual?<span class="cel-no"> Después haga reaccionar.</span>');
  }

  /** Todo sale de aquí: con vinagre, de globo_calc.js; con las otras dos, de conservacion_calc.js */
  function L(k) {
    if (op.reaccion !== 'bicarbonato') { const r = lectura({ reaccion: op.reaccion, recipiente: op.recipiente, k, fraccion: op.fraccion, vacio: op.vacio, decimales }); return { ...r, macro: { salto: false, globo: 0, infla: 0, niebla: 0 }, medidas: { presion: 1, globo: 0 }, error: null }; }
    const e = matrazCon({ vinagre: op.vinagre, bicarbonato: op.bicarbonato, cierre: op.recipiente, k, vacio: op.vacio, apretado: op.apretado, decimales }); return { ...e, lectura: e.medidas.masa, avance: 1 };
  }
  function receta(rf) {
    if (op.reaccion === 'bicarbonato') return { ...rf.particulas, marcas: { despues: rf.macro.salto || op.recipiente === 'abierto' ? [['co2', rf.unidades, 'fuera']] : [] } };
    const R = REACC[op.reaccion], U = REACCIONES[op.reaccion].unidades, por = (l, n) => l.map(([q, c]) => [q, c * n]).filter(([, n2]) => n2 > 0);
    if (op.reaccion === 'precipitado') return { antes: por(R.r, U), despues: por(R.p, U) };
    const u = rf.unidades, fe = [[R.r[0][0], R.r[0][1] * U]], o = R.r[1];
    return { antes: [...fe, ...por([o], u)], despues: [...por(R.p, u), ...por([R.r[0]], U - u)], marcas: { antes: op.recipiente === 'abierto' ? [[o[0], o[1] * u, 'fuera']] : [] } };
  }
  const atomosTx = (o) => {
    const l = Object.entries(o).filter(([, n]) => n > 0).map(([s, n]) => `${s} ${n}`);
    if (!l.length) return '—';
    const corte = Math.ceil(l.length / 2);
    return [l.slice(0, corte), l.slice(corte)].filter((x) => x.length).map((x) => x.join(' · ')).join('\n');
  };

  /* ---------- retos ---------- */
  let retos = null;
  const pd = panelDerecho(app, 'Retos', { abierto: false, clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && !retos) abrirRetos(); } });
  function abrirRetos() {
    retos = tableroRetos(app, { retos: MATRAZ, estado: () => ({ reaccion: op.reaccion, cierre: op.recipiente, vinagre: op.vinagre, bicarbonato: op.bicarbonato, hecho: rep.estado().fin, e: L(1) }), verEnEscena(r, v, res) {
      if (app.compacto()) app.abrirHoja(false);
      if (!res.bien && ERRORES[v.error]) consecuencia(esc, v.error); else dejar(v.ver); // si se equivocó, ve lo que pasa con el montaje que falla
    } });
    pd.cuerpo.replaceChildren(retos.el);
  }

  /* ---------- celular: «Medir» e «Info» ---------- */
  const verLupa = (si) => { soloLupa = si; if (si) capas.avanzar(2); colocar(); app.encuadrarLibre(medirCaja(), v3(0, 0.12, 1), 1.04, { suave: true }); };
  app.atomos.poner({ titulo: 'Medir', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[C.el, C.casa], [bAp, casaAp], [car, casaCar], [tab, casaM], [nota.el, notaCasa]], info: { titulo: 'Ver la lupa de cerca con la ecuación', alTocar: () => { app.cerrarHojas(); verLupa(!soloLupa); } } });

  preparar(); colocar(); capas.avisar(); verCapas();
  if (pre?.dice) fin.decir(`<b>Mejora:</b> ${pre.dice} Haga reaccionar y compare.`);

  app.extra.vida = {
    reaccion: () => op.reaccion, recipiente: () => op.recipiente, fraccion: () => op.fraccion, vacio: () => op.vacio, prediccion: () => pred, decimales: () => decimales,
    t: () => rep.estado().t, k: () => kVisto, lectura: () => L(kVisto).lectura, inicial: () => L(0).lectura,
    veredicto: () => veredicto(L(0).lectura, L(kVisto).lectura).estado, fuera: () => L(kVisto).fuera, dentro: () => L(kVisto).dentro,
    parte: 'matraz', estado: () => L(kVisto), vinagre: () => op.vinagre, bicarbonato: () => op.bicarbonato, apretado: () => op.apretado, capas, foto: esc.foto, errar: (id) => consecuencia(esc, id), retos: () => retos, lupa: L3, emisores: () => [burbujas, niebla],
  };

  const COLOR_METAL = new THREE.Color('#9AA3B0'), COLOR_OXIDO = new THREE.Color('#9A4A2E');
  const paso = (a, b, s) => v3(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, a.z + (b.z - a.z) * s);
  const cruza = crearCruce();

  return {
    caja: () => medirCaja(),
    actualizar(dt, t) {
      dt = Math.min(dt, 1 / 20); colocar();
      const e = rep.actualizar(dt), quieto = menosMovimiento();
      // en calma hay tres cuadros fijos: antes, durante (al apretar por primera vez) y después
      const k = e.nuevo ? 0 : e.fin || e.paso > 1 ? 1 : e.paso === 1 ? e.k : quieto && e.k > 0.9 && e.t !== tTramo ? 0.5 : 0;
      kVisto = k; if (e.andando || (quieto && k > 0)) capas.avanzar(1);
      const r = L(k), r0 = L(0), rf = L(1);
      const R = op.reaccion, rec = op.recipiente, herr = R === 'herrumbre', vin = R === 'bicarbonato';
      const avance = rf.avance; // cuánto del reactivo llega a reaccionar
      const cal = quieto ? 0 : t;

      // montaje
      const nivel = vin ? 0.28 + 0.5 * (op.vinagre / CLASICO.vinagre) : 0.78, yLiq = base + 0.08 * ESC, hLiq = (nivel - 0.03) * ESC;
      mz.g.visible = rec !== 'valvula'; frasco.visible = !mz.g.visible;
      mz.poner(rec === 'tapon' && r.macro.salto ? 'abierto' : rec, 0, rec === 'globo' && !op.apretado ? (vin ? enTramo(k, 0.08, 0.98) * rf.macro.infla : 0) : 0);
      mz.liq.visible = !herr; mz.nivel(nivel); enFrasco.scale.y = nivel * 0.8;
      vasito.visible = !herr;
      vasito.rotation.z = 2.1 * enTramo(k, 0, 0.18);
      manguera.visible = vin && (rec === 'valvula' || (rec === 'tapon' && !r.macro.salto));
      suelto.visible = r.macro.salto;
      if (suelto.visible) { const s = Math.min(1, (k - r.macro.kSalta) / Math.max(0.02, Math.min(0.16, 1 - r.macro.kSalta))), y1 = base + 0.24; suelto.position.set(1.05 * s, boca + (y1 - boca) * s * s + 4.4 * s * (1 - s), 0.75 * s); suelto.rotation.z = -7.4 * s; }
      virutilla.visible = herr;
      metal.color.copy(COLOR_METAL).lerp(COLOR_OXIDO, herr ? k * avance : 0);
      const arde = herr && k > 0.02 && k < 0.98 && avance > 0;
      metal.emissive.set(arde ? '#C8561F' : '#000000');
      metal.emissiveIntensity = arde ? 0.7 + 0.2 * Math.sin(cal * 9) : 0;
      chispas.poner((i) => (arde ? [(azar(i, 21) - 0.5) * 1.4, base + 0.45 + ((cal * 0.9 + azar(i, 22)) % 1) * 1.2, (azar(i, 23) - 0.5) * 0.5, 0.045] : null));

      // lo que cae del vasito
      const cae = enTramo(k, 0.06, 0.28), cuanto = Math.min(26, 8 + 4 * op.bicarbonato);
      polvo.poner((i) => {
        if (!vin || k >= 0.5 || i >= cuanto) return null;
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
      const hierve = vin ? enTramo(k, 0.08, 0.22) * (1 - enTramo(k, 0.8, 0.98)) : 0;
      if (e.andando) { // solo la reacción que libera CO₂ burbujea; el precipitado cae en silencio, con un crujido leve al formarse
        if (vin && k < 0.98) sonido.mantener('burbujas', 0.8 * hierve);
        if (arde) sonido.mantener('llama', 0.35);
      }
      if (cruza('solido', e.paso + e.k, 1.25) && R === 'precipitado') sonido.tocar('cristal');
      if (cruza('salto', r.macro.salto ? 1 : 0, 0.5) && r.macro.salto && e.andando) sonido.tocar('rebote');
      burbujas.g.position.y = yLiq + 0.02; burbujas.g.scale.y = hLiq / 0.8; burbujas.vivir(dt, hierve);
      // al terminar, la niebla se va deteniendo: en 8 s queda quieta y la app deja de gastar batería
      const fN = r.macro.niebla * (k >= 1 ? 0.55 : enTramo(k, 0.1, 0.3)), otra = fN !== fuerzaNiebla; trasFin = k < 1 || otra ? 0 : trasFin + dt; fuerzaNiebla = fN;
      if (otra || trasFin < 8.25) niebla.vivir(dt * (0.55 - trasFin / 15), fN); tGas.visible = pista.lupa && fuerzaNiebla > 0.1;
      solido.poner((i) => {
        if (R !== 'precipitado' || k <= 0.1 + azar(i, 11) * 0.6) return null;
        const baja = enTramo(k, 0.4, 0.98);
        const y = yLiq + azar(i, 12) * hLiq * (1 - baja) + baja * azar(i, 13) * 0.18;
        return [(azar(i, 14) - 0.5) * 2.2, y, (azar(i, 15) - 0.5) * 1, 0.085];
      });

      // la lupa: los mismos átomos, dentro y fuera
      L3.receta(receta(rf)); L3.poner(k); L3.mirar(app.camera);
      tl.escribir(tCuenta, `En total: ${Object.entries(r.total).map(([s, n]) => `${s} ${n}`).join(' · ')}`);

      // campana, borde y recuento
      campana.visible = op.vacio;
      lCampana.visible = op.vacio;
      borde.visible = lSistema.visible = lDentro.visible = lFuera.visible = op.atomos && pista.lupa;
      if (borde.visible) {
        ponerBorde(rec === 'globo' ? Math.max(boca + 1.9, yTit - 0.45) : rec === 'valvula' ? base + 3.95 : rec === 'tapon' && !r.macro.salto ? boca + 0.45 : boca + 0.1);
        escribir(tl, lDentro, `Dentro\n${atomosTx(r.dentro)}`);
        escribir(tl, lFuera, `Fuera\n${atomosTx(r.fuera)}`);
      }
      termo.visible = lTemp.visible = op.termo;
      const temp = 20 + TEMP[R] * enTramo(k, 0.05, 0.8) * (herr ? avance : 1);
      tubo.poner((temp + 10) / 120);
      escribir(tl, lTemp, `${Math.round(temp)} °C`);

      // balanza, medidores y carteles
      const d = decimales;
      escribir(tl, pantalla, `${cifra(r.lectura, d)} g`);
      escribir(tl, antes, `Al empezar\n${cifra(r0.lectura, d)} g`);
      const v = veredicto(r0.lectura, r.lectura);
      const frase = v.estado === 'conserva' ? 'La masa no cambió' : v.estado === 'error' ? 'Cambió solo 0,01 g' : v.dm < 0 ? `La balanza marca ${cifra(-v.dm, d)} g menos` : `La balanza marca ${cifra(v.dm, d)} g más`;
      const cambio = v.dm ? `${cifra(Math.abs(v.dm), d)} g ${v.dm < 0 ? 'menos' : 'más'}` : k ? 'Igual' : 'Al empezar';
      limP.peligro = rec === 'valvula' ? 99 : SALTA * 0.9; palP.cuidado = rec === 'valvula' ? 'El frasco aguanta' : 'Sube'; palP.bien = r.macro.salto ? 'Saltó el corcho' : 'Igual al aire';
      mMasa.poner(r.lectura); mMasa.decir(`${v.dm < 0 ? '▼' : v.dm > 0 ? '▲' : '='} ${cambio}`); mGlobo.poner(r.medidas.globo); mGlobo.decir(rec !== 'globo' ? 'Sin globo' : op.apretado ? 'Apretado' : r.medidas.globo ? 'Inflado' : 'Desinflado'); mPres.poner(r.medidas.presion);
      num.poner(`${cifra(r.lectura, d)} g`, k ? cambio : 'al empezar');
      const cabe = !pista.lupa /* con la lupa a la vista, la frase de abajo y el número de arriba ya lo dicen: el título sería la tercera vez */; antes.visible = cabe || !alta; tMan.visible = !(alta || baja) || !pista.lupa || manguera.visible;
      const varia = /perdida|ganancia/.test(v.estado); titulo.visible = cabe && !e.fin; igualT.visible = cabe && e.fin && !varia; menos.visible = cabe && e.fin && varia;
      escribir(tl, titulo, `${REACCIONES[R].nombre} · ${NOMBRE_REC[rec].toLowerCase()}`);
      escribir(tl, igualT, frase); escribir(tl, menos, frase);
      nota.poner(e.fin && !op.vacio ? rf.error : null);

      // tabla de átomos
      const clave = JSON.stringify([r.dentro, r.fuera]);
      if (clave !== tablaAntes) {
        tablaAntes = clave;
        tabla.innerHTML = '';
        for (const s of Object.keys(r.dentro)) tabla.append(h('tr', {}, h('td', {}, s), h('td', {}, String(r.dentro[s])), h('td', {}, String(r.fuera[s])), h('td', {}, String(r.dentro[s] + r.fuera[s]))));
      }

      const real = v.dm < -1e-9 ? 'baja' : v.dm > 1e-9 ? 'sube' : 'igual', motivo = porque(R, rec, op.vacio, rf.macro.salto, op.apretado);
      ponerTexto(estado, e.fin
        ? `${frase}.${pred ? ` Usted predijo que ${PREDICCION[pred]}: ${pred === real ? '✓ acertó' : 'no fue así'}.` : ''} ${motivo}`
        : e.nuevo ? `Al empezar la balanza marca ${cifra(r0.lectura, d)} g.` : quieto ? 'Durante: el gas se está formando y los átomos se reordenan.' : 'Los átomos se reordenan…');
      estado.hidden = false;

      if (e.fin && !listo) {
        listo = true; if (hechos++ || !e.nuevo) capas.avanzar(2);
        fin.decir(`<b>${frase}.</b> ${motivo}`);
        const q = rec === 'tapon' && !rf.macro.salto ? 'tapon' : vin && rec === 'abierto' ? 'abierto' : R === 'precipitado' ? 'precipitado' : null; if (q) fin.preguntar(q);
      }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    salir() { C.quitar(); app.atomos.quitar(); casaM.remove(); num.quitar(); if (retos) retos.quitar(); quitarPanelDer(app); fin.quitar(); tl.salir(); },
  };
}

function porque(R, rec, vacio, salto, apretado) {
  if (R === 'herrumbre') {
    return rec === 'abierto' ? 'Entró O₂ del aire y se unió al hierro: por eso pesa más.'
      : `En el matraz cerrado el O₂ alcanza para cerca del ${Math.round(alcanceTapado() * 100)} % del hierro y el resto queda sin arder. La masa no cambia.`;
  }
  if (R === 'precipitado') return 'No entra ni sale gas: se formó un sólido dentro del matraz.';
  if (rec === 'abierto') return 'El CO₂ salió por la boca: se fue del sistema, no desapareció.';
  if (salto) return 'Se juntó tanto gas que el corcho saltó: el CO₂ salió de golpe. El corcho cayó en el plato y sigue pesando.';
  if (rec === 'tapon' || rec === 'valvula') return 'Cerrado: los mismos átomos quedan dentro y la masa no cambia.';
  if (apretado) return 'El globo apretado ya no ocupa lugar en el aire: sin empuje, la balanza marca lo mismo que al empezar. No salió nada.';
  return vacio ? 'Sin aire no hay empuje: la balanza marca lo mismo que al empezar.' : 'El globo atrapó el CO₂: no salió nada. Marca menos porque el aire empuja el globo hacia arriba.';
}
