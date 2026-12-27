// OA 20 · Rendimiento (actividad 4 del programa): cobre a partir de 10,0 g de sulfato de cobre(II) pentahidratado y
// zinc. Lo que se pesa casi nunca es lo que dice el cálculo; sobre 100 % el cobre está húmedo.
import * as THREE from 'three';
import { h, seccion, segmentado, reproductor, ponerTexto, IC } from '../../ui.js';
import { bloqueCalculo, D, cociente, producto } from '../../notacion_vista.js';
import { texto } from '../comun.js';
import { cierre, cajaDe } from './taller.js';
import { montar, enTramo, vaso, nube, azar } from './reac_comun.js';
import { mesa, balanzaDigital, embudo, erlenmeyer, soporte, cristales, gota, velo, torno, cajita, juntar } from '../../piezas.js';
import { cifra, masaMolar, rendimiento } from './estequio_calc.js';
import { ECS, SAL, cobreTeorico, cobrePesado } from './estequio_datos.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';

const PASOS = ['Pesar', 'Disolver', 'Agregar zinc', 'Filtrar', 'Secar', 'Pesar el cobre'];
const PISO = -2.0;
const X_BAL = -5.4, X_VASO = -2.6, X_FILTRO = 0.1, X_SECAR = 2.5, X_BARRA = [4.4, 6.0];
const N_CU = 40, N_PERDIDOS = 7;
const CASOS = {
  'cuidado-seco': 'Buen resultado: siempre se pierde algo',
  'pierde-seco': 'Parte quedó en el filtro y en el vaso',
  'cuidado-humedo': 'Imposible: está pesando agua junto con el cobre',
  'pierde-humedo': 'Imposible: el agua escondió la pérdida',
};

export function escenaRendimiento(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-7, -3.6, 7, 3.4), [0, 0.12, 1], 45);
  const fin = cierre(app, 'estequiometria/rendimiento', [
    { id: 'calcular', q: 'Debían salir 2,55 g y se pesaron 2,0 g. ¿Cuál es el rendimiento?', op: ['Cerca de 78 %', 'Cerca de 128 %', '55 %'], ok: 0,
      si: '2,0 g ÷ 2,55 g × 100 ≈ 78 %.', no: 'Rendimiento = lo que se pesó ÷ lo que debía salir, por 100.' },
    { id: 'imposible', q: 'Le da 114 %. ¿Qué pasó?', op: ['El cobre estaba húmedo o con impurezas', 'Se creó cobre', 'La reacción fue muy buena'], ok: 0,
      si: 'La balanza también pesa el agua: no se crea materia.', no: 'No se puede obtener más cobre que el que había en la sal. ¿Qué más se está pesando?' },
  ], { unaVez: true });
  const op = { filtrado: 'cuidado', seco: true };
  const teorico = cobreTeorico();

  // mesón, balanza, vaso, embudo con papel filtro sobre el matraz y plancha de secado
  mesa(tl, { ancho: 14.4, fondo: 2.6, alto: 0.26, x: -0.1, y: PISO, apoyos: [[X_BAL + 0.1, 0, 1.05, 0.85], [X_VASO + 0.1, 0, 1], [X_FILTRO + 0.1, 0, 0.8], [X_SECAR + 0.1, 0, 1, 0.75]] });
  const bal = balanzaDigital(tl, { x: X_BAL, y: PISO, ancho: 1.9, alto: 0.5, hondo: 1.5, plato: 0.74 });
  const cuba = vaso(tl, X_VASO, PISO, 0.95, 2.2);
  const recibe = erlenmeyer(tl, { x: X_FILTRO, y: PISO, escala: 0.5, color: '#B9D8EF', opacidad: 0.38, nivel: 0.2 });
  const Y_EMB = PISO + 1.12, Y_PAPEL = Y_EMB + 0.58;
  embudo(tl, { x: X_FILTRO, y: Y_EMB, r: 0.75, alto: 0.8, vastago: 0.55 });
  soporte(tl, 2.16, [[2.04, 0.95, 0.38]], { x: X_FILTRO, y: PISO, z: -0.95, pie: [0.7, 1.1] }).rotation.y = Math.PI / 2;
  // la plancha: caja con su placa y su perilla; el piloto se enciende al secar. El cobre se seca a fuego suave: la placa no llega al rojo
  const YP = PISO + 0.42;
  tl.malla(tl.guardar(juntar([[cajita(1.8, 0.36, 1.35, 0.07), [0, 0.18, 0]], [new THREE.CylinderGeometry(0.13, 0.15, 0.09, 18), [0.55, 0.18, 0.7], [Math.PI / 2, 0, 0]]])), tl.mat({ color: '#4A5568', roughness: 0.5, metalness: 0.3 }), X_SECAR, PISO, 0);
  tl.malla(tl.guardar(torno([[0, 0], [0.72, 0], [0.74, 0.02], [0.72, 0.06], [0, 0.06]])), tl.mat({ color: '#D9DDE4', roughness: 0.55 }), X_SECAR, PISO + 0.36, 0);
  const piloto = tl.mat({ color: '#5A3A30', emissive: '#FF7A1A', emissiveIntensity: 0, roughness: 0.4 });
  tl.bola(0.06, piloto, X_SECAR - 0.55, PISO + 0.18, 0.69);
  // dos cápsulas de porcelana iguales: en una se pesa y en la otra se seca
  const geoPlato = tl.guardar(torno([[0, 0], [0.3, 0], [0.52, 0.07], [0.62, 0.17], [0.64, 0.18], [0.6, 0.19], [0.5, 0.11], [0.28, 0.04], [0, 0.04]])), loza = tl.mat({ color: '#F1F2F0', roughness: 0.4 });
  const Y_PLATO = bal.arriba + 0.04, Y_SECA = YP + 0.04;
  tl.malla(geoPlato, loza, X_BAL, bal.arriba, 0); tl.malla(geoPlato, loza, X_SECAR, YP, 0);
  const vapor = velo(tl, { x: X_SECAR, y: YP + 0.3, ancho: 0.7, alto: 1.5, r: 0.24 }), filtrado = gota(tl, 0.07, { x: X_FILTRO, color: '#A9D2F0' });

  // sulfato de cobre (prismas azules), zinc (trozos grises), cobre (granos rojizos) y gotas de agua. Se pintan después del líquido
  const sal = cristales(tl, { tipo: 'prisma', n: 26, color: '#1F62CC', enAgua: true });
  const zinc = cristales(tl, { tipo: 'trozo', n: 9, color: '#97A1B3', enAgua: true, semilla: 3 });
  const cobre = cristales(tl, { tipo: 'grano', n: N_CU, enAgua: true, semilla: 5, material: tl.mat({ color: '#B4552D', metalness: 0.35, roughness: 0.6, flatShading: true }) });
  const gotas = nube(tl, 14, tl.mat({ color: '#6FB4EC', roughness: 0.1, transparent: true, opacity: 0.85 }));

  // columnas finales: teórico y pesado (1 g = 1 unidad de alto)
  const barraT = tl.caja(1, 1, 1, tl.mat({ color: '#8A93A3', roughness: 0.5 }), X_BARRA[0], PISO, 0);
  const barraP = tl.caja(1, 1, 1, tl.mat({ color: '#C8754A', metalness: 0.4, roughness: 0.4 }), X_BARRA[1], PISO, 0);
  app.letreros.solidos = [barraT, barraP]; // de lado, una columna tapa los textos de la otra
  const lT = rotulo(tl, `Teórico\n${cifra(teorico)} g`, X_BARRA[0], PISO - 0.75, { prio: 2, alto: 0.96 });
  const lP = rotulo(tl, 'Pesado\n? g', X_BARRA[1], PISO - 0.75, { prio: 2, alto: 0.96 });
  rotulo(tl, 'Balanza', X_BAL, PISO - 0.65);
  rotulo(tl, 'Disolución', X_VASO, PISO - 0.65);
  rotulo(tl, 'Filtro', X_FILTRO, PISO - 0.65);
  rotulo(tl, 'Secado', X_SECAR, PISO - 0.65);
  const lectura = rotulo(tl, '0,0 g', X_BAL, PISO + 1.75, { prio: 2 });
  const paso = rotulo(tl, ' ', -1.4, 3.2, { prio: 3, extra: COLOR_FUERTE });
  const nota = rotulo(tl, ' ', -1.4, 2.3, { prio: 2, alto: 0.96 });
  const porc = rotulo(tl, ' ', 5.2, 1.55, { prio: 3, extra: {} });
  const porcRojo = rotulo(tl, ' ', 5.2, 1.55, { prio: 3, extra: COLOR_ROJO });

  const rep = reproductor({ pasos: PASOS.map((t) => ({ t, dur: 3 })), accion: { texto: 'Hacer el experimento', icono: IC.play } });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const cambiar = () => { rep.reiniciar(); fin.decir('Apriete <b>Hacer el experimento</b> y compare lo pesado con lo teórico.'); };
  const segF = segmentado([['cuidado', 'Con cuidado'], ['pierde', 'Se pierde un poco']], 'cuidado', (v) => { op.filtrado = v; cambiar(); });
  const segS = segmentado([['si', 'Bien seco'], ['no', 'Todavía húmedo']], 'si', (v) => { op.seco = v === 'si'; cambiar(); });
  app.panel.append(
    texto('Se ponen <b>10,0 g de sulfato de cobre(II)</b> (azul) en agua y <b>3,0 g de zinc</b>: <b>Zn + CuSO₄ → ZnSO₄ + Cu</b>. ¿Cuánto cobre se obtiene?'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Al filtrar'), segF),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Secado'), segS),
    h('div', { 'data-dock': '' }, rep), estado,
    seccion('El cálculo teórico',
      bloqueCalculo(cociente(D('10,0', 'g'), D(masaMolar(SAL.f), 'g/mol')), { d: 5, titulo: 'Mol de sulfato de cobre' }),
      bloqueCalculo(producto(cociente(D('10,0', 'g'), D(masaMolar(SAL.f), 'g/mol')), D(masaMolar('Cu'), 'g/mol')), { d: 4, titulo: 'Gramos de cobre que deberían salir' }),
      texto(`Para eso bastan ${cifra((SAL.g / masaMolar(SAL.f)) * masaMolar('Zn'))} g de zinc: se ponen 3,0 g, así que limita el sulfato de cobre.`)),
    texto(`El sulfato de cobre azul trae agua en sus cristales: <b>CuSO₄·5H₂O</b>. Esa agua también se pesa, por eso se usa ${cifra(masaMolar(SAL.f))} g/mol y no ${cifra(masaMolar(ECS.cobre.r[1][0]))}.`),
    texto('Las masas pesadas son de un <b>ejemplo</b>, no de una medición.', 'suave'),
    texto('<b>Seguridad:</b> el zinc sobrante se elimina con ácido clorhídrico, paso que hace solo el o la docente. Los restos no se botan al desagüe.', 'suave'));
  fin.decir('Apriete <b>Hacer el experimento</b> y compare lo pesado con lo teórico.');

  let listo = false;
  const info = () => { const pesado = cobrePesado(op); return { pesado, ...rendimiento(pesado, teorico), clave: `${op.filtrado}-${op.seco ? 'seco' : 'humedo'}` }; };
  let estadoVisto = { liquido: 'agua', cobre: 0 };
  app.extra.vida = {
    t: () => rep.estado().t, paso: () => rep.estado().paso, opciones: () => ({ ...op }), teorico: () => teorico, pesado: () => info().pesado,
    porcentaje: () => info().pct, estado: () => info().estado, liquido: () => estadoVisto.liquido, cobre: () => estadoVisto.cobre,
  };

  const AZUL = new THREE.Color('#2E78D2'), AGUA = new THREE.Color('#B9D8EF'), mezcla = new THREE.Color();
  // dónde está cada grano de cobre según el sitio
  const enVaso = (i) => [X_VASO + (azar(i, 1) - 0.5) * 1.35, PISO + 0.12 + azar(i, 2) * 0.28, (azar(i, 3) - 0.5) * 0.8];
  const enFiltro = (i) => { const alto = 0.16 + azar(i, 5) * 0.3, R = alto * 0.62 * Math.sqrt(azar(i, 4)), a = azar(i, 6) * 6.28; return [X_FILTRO + Math.cos(a) * R, Y_PAPEL + alto, Math.sin(a) * R]; };
  // un montoncito en la cápsula: más alto al centro
  const monton = (i, x, y) => { const q = Math.sqrt(azar(i, 7)), a = azar(i, 9) * 6.28; return [x + Math.cos(a) * q * 0.42, y + 0.05 + 0.05 * q + azar(i, 8) * 0.24 * (1 - q * q), Math.sin(a) * q * 0.4]; };
  const enPlato = (i) => monton(i, X_SECAR, Y_SECA), enBalanza = (i) => monton(i, X_BAL, Y_PLATO);
  const viaje = (a, b, k, alto = 1.6) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(Math.PI * k) * alto, a[2] + (b[2] - a[2]) * k];

  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      // avance de cada paso: 0 antes de llegar, 1 cuando ya pasó
      const P = PASOS.map((_, i) => (e.nuevo ? 0 : e.fin || e.paso > i ? 1 : e.paso === i ? e.k : 0));
      const n = info();

      // sal: en la balanza, después cae al vaso y se disuelve
      sal.poner((i) => {
        const a = monton(i, X_BAL, Y_PLATO + 0.05);
        const b = [X_VASO + (azar(i, 14) - 0.5) * 1.2, PISO + 0.2 + azar(i, 15) * 0.3, (azar(i, 16) - 0.5) * 0.7];
        const k = enTramo(P[1], 0, 0.35);
        const r = 0.13 * (1 - enTramo(P[1], 0.35, 0.65));
        return r > 0.01 ? [...viaje(a, b, k), r] : null;
      });
      // líquido: agua → azul (al disolver) → casi incoloro (con zinc) → pasa al matraz
      const azul = enTramo(P[1], 0.15, 0.5) * (1 - enTramo(P[2], 0.1, 0.95));
      mezcla.copy(AGUA).lerp(AZUL, azul);
      const drena = enTramo(P[3], 0.05, 0.6);
      cuba.liquido(0.62 * (1 - drena) + 0.02, `#${mezcla.getHexString()}`, 0.36 + 0.04 * azul); // nunca más opaco: adentro hay cristales y granos
      recibe.liq.malla.visible = drena > 0.01; recibe.liq.nivel(0.15 + 1.1 * drena);
      filtrado.poner(drena > 0 && drena < 1 ? (e.t * 1.7) % 1 : 0, Y_EMB, PISO + 0.1 + 0.55 * drena);
      // zinc: cae en el vaso y queda lo que sobra
      const caeZinc = enTramo(P[2], 0, 0.25);
      zinc.poner((i) => (P[2] <= 0 || i >= (P[2] > 0.6 ? 3 : 9) ? null : [X_VASO + (azar(i, 21) - 0.5) * 1.2, PISO + 0.16 + (1 - caeZinc) * (1.8 + azar(i, 22)), (azar(i, 23) - 0.5) * 0.6, 0.12]));
      // cobre: aparece en el vaso, va al filtro, al plato y a la balanza
      let visibles = 0;
      const sale = enTramo(P[2], 0.15, 0.95);
      cobre.poner((i) => {
        if (i >= N_CU * sale) return null;
        const pierde = op.filtrado === 'pierde' && i % (N_CU / N_PERDIDOS | 0) === 0;
        visibles++;
        let p = enVaso(i);
        if (!pierde) {
          if (P[3] > 0) p = viaje(enVaso(i), enFiltro(i), enTramo(P[3], 0.1, 0.8), 1.4);
          if (P[4] > 0) p = viaje(enFiltro(i), enPlato(i), enTramo(P[4], 0, 0.35), 1);
          if (P[5] > 0) p = viaje(enPlato(i), enBalanza(i), enTramo(P[5], 0, 0.45), 2.4);
        }
        return [p[0], p[1], p[2], 0.075];
      });
      // gotas de agua: se ven sobre el cobre mojado; con el secado completo desaparecen
      const secando = enTramo(P[4], 0.35, 0.95);
      const agua = op.seco ? 1 - secando : 1;
      gotas.poner((i) => {
        if (P[3] < 0.5) return null;
        if (i >= 14 * agua) return null;
        let p = enFiltro(i + 2);
        if (P[4] > 0) p = viaje(enFiltro(i + 2), enPlato(i + 2), enTramo(P[4], 0, 0.35), 1);
        if (P[5] > 0) p = viaje(enPlato(i + 2), enBalanza(i + 2), enTramo(P[5], 0, 0.45), 2.4);
        return [p[0], p[1] + 0.14, p[2] + 0.1, 0.07];
      });
      const calienta = P[4] > 0.3 && P[4] < 1;
      piloto.emissiveIntensity = calienta ? 1.6 : 0;
      vapor.vivir(e.t, calienta ? enTramo(P[4], 0.35, 0.5) * (1 - enTramo(P[4], 0.85, 1)) : 0); // el agua que se va del cobre

      // letreros
      const pesada = enTramo(P[5], 0.45, 0.7);
      escribir(tl, lectura, P[5] >= 0.45 ? `${cifra(n.pesado * pesada, 1)} g` : P[1] > 0.1 ? '0,0 g' : `${cifra(SAL.g, 1)} g`);
      escribir(tl, paso, e.nuevo ? 'Sulfato de cobre(II) y zinc' : e.fin ? `Obtenido: ${cifra(n.pesado, 1)} g de cobre` : `${e.paso + 1} de 6 · ${PASOS[e.paso]}`);
      const altoT = teorico * (e.fin || e.paso === 5 ? enTramo(P[5], 0.45, 0.9) : 0);
      const altoP = n.pesado * (e.fin || e.paso === 5 ? enTramo(P[5], 0.55, 1) : 0);
      for (const [b, alto] of [[barraT, altoT], [barraP, altoP]]) {
        b.visible = alto > 0.01; b.scale.set(1, Math.max(0.001, alto), 0.7); b.position.y = PISO + alto / 2;
      }
      escribir(tl, lP, e.fin ? `Pesado\n${cifra(n.pesado, 1)} g` : 'Pesado\n? g');
      const imposible = n.estado === 'imposible';
      porc.visible = e.fin && !imposible; porcRojo.visible = e.fin && imposible;
      const txtPct = `Rendimiento: ${cifra(n.pct, 1)} %`;
      escribir(tl, porc, txtPct); escribir(tl, porcRojo, txtPct);
      nota.visible = e.fin;
      escribir(tl, nota, `${CASOS[n.clave]}\n(masas de ejemplo)`);
      estadoVisto = { liquido: azul > 0.4 ? 'azul' : P[2] > 0.5 ? 'incoloro' : 'agua', cobre: visibles };
      ponerTexto(estado, e.fin ? `Rendimiento: ${cifra(n.pct, 1)} %. ${CASOS[n.clave]}.` : e.nuevo ? `Teórico: ${cifra(teorico)} g de cobre.` : `${PASOS[e.paso]}…`);
      estado.hidden = false;
      if (e.fin && !listo) { listo = true; fin.preguntar(imposible ? 'imposible' : 'calcular'); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    caja: () => cajaDe(-7, -3.6, 7, 3.4),
    salir() { fin.quitar(); tl.salir(); },
  };
}
