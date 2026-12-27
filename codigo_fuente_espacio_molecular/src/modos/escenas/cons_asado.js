// OA 18 · ¿Adónde fue la masa?: el carbón de un asado. En la parrilla queda la ceniza; el resto se fue como CO₂.
import * as THREE from 'three';
import { h, seccion, boton, reproductor, ponerTexto, IC } from '../../ui.js';
import { bloqueCalculo, ponerCalculo, D, cociente } from '../../notacion_vista.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar, azar, enTramo, fuego } from './reac_comun.js';
import { moleculas } from './enjambre.js';
import { cajita, juntar, cristales, sombras } from '../../piezas.js';
import { cifra, masaMolar, txFormula } from './estequio_calc.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE } from './estequio_comun.js';
import { ASADO, asado, EC_CARBON } from './conservacion_calc.js';
import { COLOR_OK } from './cons_comun.js';
import { edicionLibre } from '../../edicion_libre.js';

const PISO = -2.6, ALTO = 4.6, X_PAR = -3.3, X_ANTES = 2.0, X_AHORA = 4.6;
const corto = (x) => cifra(x, 1).replace(/,0$/, '');

export function escenaAsado(app, grupo) {
  const caja = cajaDe(-6.2, -3.75, 7.4, 3.45);
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40);
  const op = { ...ASADO };
  let cocinaOk = false;
  const fin = cierre(app, 'conservacion/asado', [
    { id: 'cocina', q: '¿Por qué una balanza de cocina diría que el carbón perdió masa?', op: ['No pesa los gases: el CO₂ se fue al aire', 'El fuego destruye materia', 'La ceniza es más liviana que el carbón'], ok: 0,
      si: 'Los átomos de carbono siguen existiendo, ahora en el CO₂.', no: 'Compare la columna “Ahora” con la de “Antes”.', alAcertar: () => { cocinaOk = true; } },
    { id: 'doble', q: 'Con el doble de carbón, ¿cuánto CO₂ se forma?', op: ['El doble', 'Lo mismo', 'La mitad'], ok: 0,
      si: 'C + O₂ → CO₂: cada mol de carbono da un mol de CO₂.', no: 'Cambie el deslizador y compare los gramos.' },
  ], { unaVez: true });

  // la parrilla, el carbón y la ceniza
  const negro = tl.mat({ color: '#6A7588', roughness: 0.6, metalness: 0.3 });
  // el brasero, con el borde de adelante más bajo para ver el carbón, y la parrilla encima, sobre sus dos soportes
  const patas = [-1.7, 1.7].flatMap((x) => [-0.72, 0.72].map((z) => [new THREE.CylinderGeometry(0.06, 0.045, 0.55, 10), [x, -0.02, z], [z * -0.12, 0, x * 0.05]]));
  tl.malla(tl.guardar(juntar([[cajita(3.9, 0.1, 1.8, 0.04), [0, 0.28, 0]], [cajita(3.9, 0.55, 0.09, 0.035), [0, 0.5, -0.87]], [cajita(3.9, 0.2, 0.09, 0.035), [0, 0.34, 0.87]],
    [cajita(0.09, 0.42, 1.8, 0.035), [-1.92, 0.44, 0]], [cajita(0.09, 0.42, 1.8, 0.035), [1.92, 0.44, 0]], ...patas,
    ...[-1.92, 1.92].map((x) => [cajita(0.1, 1.15, 0.12, 0.035), [x, 1.0, -0.6]])])), negro, X_PAR, PISO, 0);
  sombras(tl, PISO - 0.28, [[X_PAR, 0, 2, 0.9]]);
  const reja = tl.mat({ color: '#8A93A3', metalness: 0.65, roughness: 0.4 }), barrote = (x, z, largo, giro) => [new THREE.CylinderGeometry(0.035, 0.035, largo, 8), [x, 1.55, z], giro];
  tl.malla(tl.guardar(juntar([...Array.from({ length: 13 }, (_, i) => barrote(-1.8 + i * 0.3, 0, 1.6, [Math.PI / 2, 0, 0])), ...[-0.8, 0.8].map((z) => barrote(0, z, 3.9, [0, 0, Math.PI / 2])), barrote(2.35, 0, 0.7, [Math.PI / 2, 0, 0]), ...[-0.35, 0.35].map((z) => barrote(2.12, z, 0.5, [0, 0, Math.PI / 2]))])), reja, X_PAR, PISO, 0);
  // carbón: trozos irregulares, negros; se ponen rojos (brasas) solo mientras arden
  const matCarbon = tl.mat({ color: '#2A2D33', roughness: 0.95, emissive: new THREE.Color('#000000'), flatShading: true });
  const carbon = cristales(tl, { tipo: 'trozo', n: 34, material: matCarbon, semilla: 3 });
  const lecho = Array.from({ length: 34 }, (_, i) => { const capa = i < 18 ? 0 : i < 28 ? 1 : 2, a = 1.6 - capa * 0.35; return [X_PAR + (((i * 0.618) % 1) - 0.5) * 2 * a, capa, (azar(i, 2) - 0.5) * (1.2 - capa * 0.35)]; });
  const ceniza = cristales(tl, { tipo: 'grano', n: 130, material: tl.mat({ color: '#B9BDC6', roughness: 1, flatShading: true }) });
  const llamas = [-0.95, 0.1, 1.0].map((dx) => fuego(tl, ['#FF7A1A', '#FFB020', '#FF5320'], X_PAR + dx, PISO + 0.75, 0.15, 0.7));

  // moléculas: O₂ que llega y CO₂ que se va
  const N = 6, delO2 = moleculas(tl, 'o2', N, 0.56), delCO2 = moleculas(tl, 'co2', N, 0.56), o2 = delO2.lista, co2 = delCO2.lista;

  // columnas “Antes” y “Ahora”: alturas proporcionales a la masa
  const COLORES = { carbon: '#3A3F4A', o2: '#E5484D', ceniza: '#B9BDC6', co2: '#5B8DEF' };
  const barra = (x, color) => tl.caja(1.25, 1, 0.9, tl.mat({ color, roughness: 0.5 }), x, PISO, 0);
  const antes = [barra(X_ANTES, COLORES.carbon), barra(X_ANTES, COLORES.o2)];
  const ahora = [barra(X_AHORA, COLORES.ceniza), barra(X_AHORA, COLORES.carbon), barra(X_AHORA, COLORES.co2), barra(X_AHORA, COLORES.o2)];
  tl.malla(tl.guardar(juntar([X_ANTES, X_AHORA].map((x) => [cajita(1.8, 0.14, 1.2, 0.05), [x, PISO - 0.09, 0]]))), reja);
  app.letreros.solidos = [...antes, ...ahora]; // de lado, una columna tapa las cifras de la otra
  const lAntes = rotulo(tl, ' ', X_ANTES, PISO - 0.75, { prio: 3, alto: 0.96 });
  const lAhora = rotulo(tl, ' ', X_AHORA, PISO - 0.75, { prio: 3, alto: 0.96 });
  const etq = (x, lado) => rotulo(tl, ' ', x, 0, { z: 0.55, lado, prio: 1 });
  const eC = etq(X_ANTES - 0.8, 'der'), eO = etq(X_ANTES - 0.8, 'der'), eG = etq(X_AHORA + 0.8, 'izq'), eZ = etq(X_AHORA + 0.8, 'izq');
  const cocina = rotulo(tl, ' ', X_PAR, PISO - 0.75, { prio: 2, alto: 0.96 });
  rotulo(tl, `${txFormula('C')} + O₂ → CO₂`, -3.3, 3.05, { prio: 2, extra: COLOR_FUERTE });
  const igual = rotulo(tl, ' ', (X_ANTES + X_AHORA) / 2, 2.85, { prio: 2, extra: COLOR_OK });

  const rep = reproductor({ pasos: [{ t: 'Encender el carbón', dur: 6 }], accion: { texto: 'Encender', icono: IC.play } });
  const cambiar = () => { rep.reiniciar(); listo = false; fin.ocultar(); fin.decir('Apriete <b>Encender</b> y mire las dos columnas.'); pintarPanel(); };
  const dC = deslizador({ etiqueta: 'Carbón', min: 50, max: 500, paso: 10, valor: op.carbon, texto: (v) => `${v} g`, alCambiar: (v) => { op.carbon = v; cambiar(); } });
  const dZ = deslizador({ etiqueta: 'Ceniza', min: 1, max: 5, paso: 0.5, valor: op.ceniza, texto: (v) => `${corto(v)} %`, alCambiar: (v) => { op.ceniza = v; cambiar(); } });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const bCarbono = bloqueCalculo(null), resto = h('p', { class: 'ptxt' });
  const cuentas = h('div', {}, bCarbono, resto);
  app.panel.append(
    texto('Se enciende el carbón de un asado. Al final en la parrilla queda muy poca ceniza. <b>¿Se perdió la masa?</b>'),
    dC, dZ, h('div', { 'data-dock': '' }, rep), estado,
    seccion('Las cuentas', cuentas),
    h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      boton('Balancear C + O₂ → CO₂ ›', () => app.irModo('reacciones', null)), boton('Proporciones en Estequiometría ›', () => app.irModo('estequiometria', 'proporciones'))),
    texto('Se supone que todo el carbón es carbono y que se quema completo. Las moléculas dibujadas son una muestra.', 'suave'));

  function pintarPanel() {
    const a = asado(op);
    ponerCalculo(bCarbono, cociente(D(a.c, 'g'), D(masaMolar('C'), 'g/mol')), { d: 2, titulo: 'Carbono que arde' });
    resto.innerHTML = `Toma ${corto(a.o2)} g de O₂ y forma <b>${corto(a.co2)} g de CO₂</b>.<br>Ceniza: ${corto(a.queda)} g.`;
  }
  let listo = false;
  fin.decir('Apriete <b>Encender</b> y mire las dos columnas.');
  pintarPanel();
  // «Editar datos»: gramos de carbón y porcentaje de ceniza exactos, con el mismo motor del asado
  estado.after(edicionLibre(app, {
    clave: 'conservacion/asado', titulo: 'Editar datos: el asado',
    campos: [{ id: 'carbon', etiqueta: 'Carbón', unidad: 'g', min: 50, max: 500, decimales: 1 }, { id: 'ceniza', etiqueta: 'Ceniza', unidad: '%', min: 1, max: 5, decimales: 1 }],
    valores: () => ({ carbon: op.carbon, ceniza: op.ceniza }),
    aplicar: (v) => { op.carbon = v.carbon; op.ceniza = v.ceniza; dC.poner(op.carbon); dZ.poner(op.ceniza); cambiar(); },
    resultados: (v) => {
      const a = asado({ carbon: v.carbon, ceniza: v.ceniza });
      return { bloques: [{ expr: cociente(D(a.c, 'g'), D(masaMolar('C'), 'g/mol')), d: 2, titulo: 'Carbono que arde' }],
        texto: `Toma ${corto(a.o2)} g de O₂ y forma ${corto(a.co2)} g de CO₂. Ceniza: ${corto(a.queda)} g.` };
    },
  }));

  let kVisto = 0;
  app.extra.vida = {
    carbon: () => op.carbon, ceniza: () => op.ceniza, t: () => rep.estado().t, k: () => kVisto,
    antes: () => asado(op).antes, ahora: () => { const a = asado(op), k = kVisto; return a.queda + a.c * (1 - k) + a.o2 * (1 - k) + a.co2 * k; },
    co2: () => asado(op).co2, o2: () => asado(op).o2,
  };

  // un tramo de columna: de y0 (abajo) con la altura que corresponde a sus gramos
  const poner = (m, y0, alto) => { m.visible = alto > 0.004; m.scale.y = Math.max(0.001, alto); m.position.y = y0 + alto / 2; return y0 + alto; };
  const llegada = v3(X_PAR, PISO + 1.15, 0.4);

  return {
    caja: () => caja,
    actualizar(dt, t) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const k = e.nuevo ? 0 : e.fin ? 1 : e.k;
      kVisto = k;
      const a = asado(op), esc = ALTO / a.antes;

      // carbón, ceniza y llamas
      const queda = 1 - enTramo(k, 0.05, 0.95);
      const talla = 0.24 + 0.05 * Math.min(1, (op.carbon - 50) / 300);
      const cuantos = 14 + Math.round(op.carbon / 25), r = talla * Math.cbrt(queda); // el volumen baja con la masa
      carbon.poner((i) => (queda < 0.02 || i >= cuantos ? null : [lecho[i][0], PISO + 0.33 + r * 0.75 + lecho[i][1] * r * 1.15, lecho[i][2], r]));
      const arde = k > 0.01 && k < 0.99;
      matCarbon.emissive.set(arde ? '#B8401A' : '#000000'); matCarbon.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 7);
      ceniza.poner((i) => (k < 0.15 ? null : [X_PAR + (azar(i, 11) - 0.5) * 3.2, PISO + 0.36 + azar(i, 12) * 0.05, (azar(i, 13) - 0.5) * 1.4, 0.065 * enTramo(k, 0.15, 0.95) * (0.6 + op.ceniza / 10)]));
      llamas.forEach((l) => l.vivir(t, arde ? 1 : 0));

      // O₂ llega desde los lados, CO₂ sube y se va
      o2.forEach((m, i) => {
        const s = Math.min(1, Math.max(0, (k - i * 0.11) / 0.3));
        m.visible = k < 0.99 && s < 0.99;
        const ini = v3(X_PAR + (i % 2 ? 1.95 : -2.4) + (i % 3 - 1) * 0.25, PISO + 1.6 + (i % 3) * 0.75, 0.3);
        m.position.copy(ini).lerp(llegada, s);
        m.rotation.z = i + t * 0.4;
      });
      co2.forEach((m, i) => {
        const s = Math.min(1, Math.max(0, (k - 0.12 - i * 0.11) / 0.32));
        m.visible = s > 0.001;
        const meta = v3(X_PAR + [-2.2, 1.7, -0.6, 2.3, -1.6, 0.7][i], [1.0, 1.55, 2.15, 0.45, -0.05, 1.05][i], 0.1);
        m.position.copy(llegada).lerp(meta, s);
        if (s >= 1) m.position.y += Math.sin(t * 1.2 + i) * 0.08;
        m.rotation.z = i * 0.7 + Math.sin(t + i) * 0.2;
      });
      delO2.seguir(); delCO2.seguir();

      // columnas
      let y = poner(antes[0], PISO, a.carbon * esc); const yC = PISO + (a.carbon * esc) / 2;
      y = poner(antes[1], y, a.o2 * esc); const yO = y - (a.o2 * esc) / 2;
      let z = poner(ahora[0], PISO, a.queda * esc);
      z = poner(ahora[1], z, a.c * (1 - k) * esc);
      const zG = z + (a.co2 * k * esc) / 2;
      z = poner(ahora[2], z, a.co2 * k * esc);
      poner(ahora[3], z, a.o2 * (1 - k) * esc);
      eC.position.y = yC; eO.position.y = yO; eG.position.y = Math.max(zG, PISO + 0.75); eZ.position.y = PISO + 0.12;
      escribir(tl, eC, `Carbón ${corto(a.carbon)} g`);
      escribir(tl, eO, `O₂ ${corto(a.o2)} g`);
      eG.visible = k > 0.15; escribir(tl, eG, `CO₂ ${corto(a.co2 * k)} g`);
      eZ.visible = k > 0.95; escribir(tl, eZ, `Ceniza ${corto(a.queda)} g`);
      escribir(tl, lAntes, `Antes\n${corto(a.antes)} g`);
      const total = a.queda + a.c * (1 - k) + a.o2 * (1 - k) + a.co2 * k;
      escribir(tl, lAhora, `Ahora\n${corto(total)} g`);
      escribir(tl, cocina, `Balanza de cocina\n${corto(a.queda + a.c * (1 - enTramo(k, 0.05, 0.95)))} g`);
      igual.visible = e.fin; escribir(tl, igual, 'Antes = Ahora');

      ponerTexto(estado, e.fin ? `En la parrilla quedan ${corto(a.queda)} g, pero con el oxígeno y el CO₂ la masa es la misma: ${corto(a.antes)} g.`
        : e.nuevo ? `Antes: ${corto(a.carbon)} g de carbón y ${corto(a.o2)} g de O₂ del aire.` : 'El carbono se une al oxígeno y forma CO₂.');
      estado.hidden = false;
      if (e.fin && !listo) {
        listo = true;
        fin.preguntar(cocinaOk ? 'doble' : 'cocina');
      }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    salir() { fin.quitar(); tl.salir(); },
  };
}
