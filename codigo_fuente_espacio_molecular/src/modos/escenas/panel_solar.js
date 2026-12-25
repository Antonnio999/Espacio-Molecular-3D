// OA 9 · El panel fotovoltaico: un día completo (6:00 a 20:00), con o sin nubes, y un corte del silicio donde la luz
// suelta electrones. La potencia sale del modelo de energia_calc.js.
import * as THREE from 'three';
import { h, reproductor, interruptor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, dec } from './taller.js';
import { montar, azar } from './reac_comun.js';
import { ampolleta, mesa, juntar, cajita, copias, codos, geoAlambre, fila, sinToque } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { TONO, terreno, bloque, tubo, unir, rocas, ruido, sol as elSol, nube, crearPaisaje } from '../../paisaje.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { SALE, SE_PONE, P_PANEL, potencia, irradiancia, energiaHasta, txHora } from './energia_calc.js';

const SUELO = -2.9, MESON = -2.5;
const duna = ruido(31), PX = -3.6; // dónde está el panel
const relieve = (x, z) => SUELO + 0.4 * Math.max(0, (-0.45 - z) / 1) * (0.55 + 0.45 * duna(x * 0.8, z)) + 0.03 * duna(x * 2, z * 2);

// panel, soporte y desierto: lo que no cambia en todo el día
function planta(K, g) {
  const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, [A, B] = ['#D3BE94', '#BDA37B'].map(RGB);
  K.malla(terreno({ ancho: 6.7, fondo: 3, radio: 0.4, bisel: 0.1, celda: LIVIANO ? 0.6 : 0.28, relieve, tono: (x, z) => { const k = 0.5 + 0.5 * duna(x * 1.2 + 3, z * 1.8); return A.map((v, i) => v + (B[i] - v) * k); }, capas: [[-3.03, TONO.tierra], [-3.2, TONO.roca]] }), { en: [PX, 0, -0.1], material: K.suelo(), padre: g });
  const P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), vara = (a, b, r = 0.045, t = '#8A93A3') => pon(tubo([[...a, r], [...b, r]], 6, 1), t), y = SUELO + 0.03;
  // dos marcos en triángulo, con sus travesaños y zapatas de hormigón
  for (const x of [PX - 1.05, PX + 1.05]) {
    vara([x, y, 0.88], [x, SUELO + 0.62, 0.78]); vara([x, y, -0.36], [x, SUELO + 1.86, -0.44]); vara([x, SUELO + 0.14, 0.86], [x, SUELO + 1.1, -0.4], 0.032); vara([x, SUELO + 0.46, 0.94], [x, SUELO + 1.98, -0.48], 0.05);
    for (const z of [0.88, -0.36]) pon(bloque(0.34, 0.12, 0.34, 0.03), TONO.hormigon, [x, SUELO + 0.05, z]);
  }
  for (const [h, z] of [[0.72, 0.68], [1.68, -0.24]]) vara([PX - 1.45, SUELO + h, z], [PX + 1.45, SUELO + h, z], 0.045);
  // un cardón y algunas rocas, como en el norte
  const verde = '#6F8F63', cx = PX - 2.6, cz = -0.75, cy = relieve(-2.6, -0.65) - 0.05;
  pon(new THREE.CapsuleGeometry(0.115, 0.92, 3, 9), verde, [cx, cy + 0.55, cz]);
  for (const [s, h, l] of [[1, 0.5, 0.3], [-1, 0.66, 0.22]]) { pon(tubo([[cx + s * 0.05, cy + h, cz, 0.06], [cx + s * 0.22, cy + h, cz, 0.07], [cx + s * 0.27, cy + h + 0.12, cz, 0.075]], 7, 5), verde); pon(new THREE.CapsuleGeometry(0.075, l, 3, 8), verde, [cx + s * 0.27, cy + h + 0.1 + l / 2, cz]); }
  pon(rocas({ lista: [[0, 0, 0.17, '#968B7F'], [0.28, 0.06, 0.11, '#A99B8C']], semilla: 5 }), undefined, [PX + 2.5, SUELO - 0.04, 0.75]); pon(rocas({ lista: [[0, 0, 0.13, '#8E8377']], semilla: 7 }), undefined, [PX - 2.75, SUELO - 0.03, 0.8]);
  K.malla(unir(P), { padre: g }); K.sombras([[PX, SUELO + 0.05, 0.25, 1.7, 0.75], [cx, cy + 0.07, cz, 0.24, 0.18]], g);
}

export function escenaPanel(app, grupo) {
  const caja = cajaDe(-7.0, -3.95, 6.6, 4.5);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 30);
  let espera = 0;
  const fin = cierre(app, 'generacion/panel', [
    { id: 'transforma', q: '¿Qué transforma un panel fotovoltaico?', op: ['La luz del Sol directamente en electricidad', 'El calor en vapor que mueve una turbina', 'El viento en electricidad'], ok: 0,
      si: 'No tiene partes que giren: la luz libera electrones en el silicio.', no: 'Mire el corte: ¿qué es lo que mueve a los electrones?', alAcertar: () => { espera = 0.001; } },
    { id: 'noche', q: '¿Y de noche?', op: ['No produce: hay que usar baterías u otras fuentes', 'Produce lo mismo', 'Produce más porque hace frío'], ok: 0,
      si: 'Por eso se guarda energía en baterías o se combina con otras fuentes.', no: 'Vea la potencia a las 20:00 en el gráfico.' },
  ], { unaVez: true });

  /* ---------- el día ---------- */
  const K = crearPaisaje(app), fijo = new THREE.Group(); fijo.userData.decorado = true; tl.raiz.add(fijo); planta(K, fijo); sinToque(fijo);
  const matSol = tl.basico({ vertexColors: true, toneMapped: false }), sol = tl.malla(tl.guardar(elSol({ r: 0.41 })), matSol, 0, 0, -0.5);
  const arco = tl.malla(tl.guardar(new THREE.TorusGeometry(3.0, 0.022, 5, LIVIANO ? 40 : 72, Math.PI)), tl.mat({ color: '#D9C27A' }), PX, -0.35, -0.8);
  arco.scale.y = 1.18;
  const gris = { claro: '#CDD4DE', oscuro: '#929CAD' };
  const nubes = K.malla(unir([[-4.75, 1.85, 0.3, 0.5, 21], [-2.55, 1.95, 0.35, 0.48, 33], [-3.75, 2.35, 0, 0.56, 45]].map(([x, y, z, e, semilla]) => ({ geo: nube({ ...gris, semilla }), en: [x, y, z], escala: [e, e * 0.95, e * 0.8] }))), { padre: tl.raiz });
  sinToque(nubes);
  // el panel inclinado sobre su soporte: marco de aluminio, lámina blanca, 24 celdas y sus hilos de plata
  const panel = new THREE.Group(); panel.position.set(PX, SUELO + 1.25, 0.2); panel.rotation.x = -0.75; tl.raiz.add(panel);
  const plata = tl.mat({ color: '#C9D1DE', metalness: 0.55, roughness: 0.35 });
  tl.malla(tl.guardar(juntar([...[-1, 1].flatMap((s) => [[cajita(3.16, 0.09, 0.15, 0.03), [0, s * 1.02, 0]], [cajita(0.09, 2.1, 0.15, 0.03), [s * 1.555, 0, 0]]]), ...Array.from({ length: 12 }, (_, i) => [new THREE.PlaneGeometry(0.014, 1.86), [-1.25 + Math.floor(i / 2) * 0.5 + (i % 2 ? 0.09 : -0.09), 0, 0.066]])])), plata, 0, 0, 0, panel);
  tl.malla(tl.guardar(new THREE.BoxGeometry(3.06, 1.98, 0.09)), tl.mat({ color: '#E4E9F0', roughness: 0.6 }), 0, 0, 0, panel);
  const celda = tl.mat({ color: '#163A6B', metalness: 0.4, roughness: 0.25, emissive: new THREE.Color('#0B2550') }), forma = new THREE.Shape(), [a1, b1, c1] = [0.232, 0.222, 0.06];
  [[-a1 + c1, -b1], [a1 - c1, -b1], [a1, -b1 + c1], [a1, b1 - c1], [a1 - c1, b1], [-a1 + c1, b1], [-a1, b1 - c1], [-a1, -b1 + c1]].forEach((p, i) => (i ? forma.lineTo(...p) : forma.moveTo(...p))); forma.closePath();
  tl.malla(tl.guardar(juntar(Array.from({ length: 24 }, (_, i) => [new THREE.ShapeGeometry(forma), [-1.25 + (i % 6) * 0.5, -0.72 + Math.floor(i / 6) * 0.48, 0.056]]))), celda, 0, 0, 0, panel);
  const eHora = rotulo(tl, ' ', PX, 4.2, { prio: 3, extra: COLOR_FUERTE });
  const eEnergia = rotulo(tl, ' ', PX, SUELO - 0.75, { prio: 2 });

  /* ---------- corte del silicio ---------- */
  const X = 3.3, Y0 = -1.77;
  mesa(tl, { ancho: 5.9, fondo: 1.9, alto: 0.28, x: 3.83, y: MESON, z: 0.1, apoyos: [[X - 3.83 - 1.6, -0.1, 0.4, 0.5], [X - 3.83 + 0.75, -0.1, 0.4, 0.5], [6.2 - 3.83, 0.45, 0.42, 0.36]] });
  tl.malla(tl.guardar(cajita(4.4, 0.95, 1.0, 0.045)), tl.mat({ color: '#5E86B8', roughness: 0.5 }), X, -0.2, 0);
  tl.malla(tl.guardar(cajita(4.4, 0.95, 1.0, 0.045)), tl.mat({ color: '#8A5E8E', roughness: 0.5 }), X, -1.15, 0);
  const metal = tl.mat({ color: '#C9D1DE', metalness: 0.8, roughness: 0.3 }), oscuro = tl.mat({ color: '#4C586C', roughness: 0.5 });
  // contactos: cuatro dedos de plata unidos por una barra, y la lámina de abajo
  tl.malla(tl.guardar(juntar([...[-1.5, -0.5, 0.5, 1.5].map((dx) => [cajita(0.18, 0.14, 1.02, 0.03), [dx, 0.34, 0]]), [cajita(3.18, 0.1, 0.12, 0.03), [0, 0.36, -0.42]], [cajita(4.4, 0.14, 1.02, 0.03), [0, -1.7, 0]]])), metal, X, 0, 0);
  // pies del corte y portalámparas con su columna
  tl.malla(tl.guardar(juntar([...[-1.6, 0.75].flatMap((dx) => [[cajita(0.3, Y0 - MESON, 0.6, 0.04), [X + dx, (Y0 + MESON) / 2, 0]], [cajita(0.6, 0.08, 0.9, 0.03), [X + dx, MESON + 0.04, 0]]]), [new THREE.CylinderGeometry(0.07, 0.07, 1.2, 14), [6.2, MESON + 0.6, 0.55]], [new THREE.CylinderGeometry(0.27, 0.31, 0.07, 24), [6.2, MESON + 0.035, 0.55]], [new THREE.CylinderGeometry(0.27, 0.22, 0.32, 24), [6.2, -1.2, 0.55]]])), oscuro);
  // del panel al corte: una celda marcada y las líneas del acercamiento
  const guia = tl.basico({ color: '#7F8EA6', toneMapped: false }), marcaCelda = [[-0.25, -0.24], [0.25, -0.24], [0.25, 0.24], [-0.25, 0.24], [-0.25, -0.24]].map(([x, y]) => [1.25 + x, 0.72 + y, 0.1]);
  tl.malla(tl.guardar(geoAlambre(codos(marcaCelda, 0.02), 0.02, 5)), guia, 0, 0, 0, panel);
  panel.updateMatrixWorld(true); const esq = (x, y) => new THREE.Vector3(1.25 + x, 0.72 + y, 0.1).applyMatrix4(panel.matrix).toArray();
  tl.malla(tl.guardar(juntar([[geoAlambre(codos([esq(0.25, 0.24), [X - 2.2, 0.27, 0.45]]), 0.016, 5)], [geoAlambre(codos([esq(0.25, -0.24), [X - 2.2, -1.72, 0.45]]), 0.016, 5)]])), guia);
  rotulo(tl, 'silicio tipo n', X - 1.0, -0.2, { z: 0.8, prio: 2 });
  rotulo(tl, 'silicio tipo p', X - 1.0, -1.15, { z: 0.8, prio: 2 });
  // circuito: de arriba a la ampolleta y de vuelta abajo
  const ruta = codos([[X + 1.5, 0.4, 0.55], [X + 1.5, 1.6, 0.55], [5.6, 1.6, 0.55], [5.6, -1.2, 0.55], [6.2, -1.2, 0.55], [6.2, -2.28, 0.55], [X + 1.5, -2.28, 0.55], [X + 1.5, -1.75, 0.55]], 0.24);
  tl.malla(tl.guardar(geoAlambre(ruta, 0.06)), tl.mat({ color: '#66789A', roughness: 0.5 }));
  const foco = ampolleta(tl, { x: 6.2, y: -1.07, z: 0.55, escala: 0.76 });
  const foton = tl.mat({ color: '#FFC928', emissive: new THREE.Color('#FFB000'), emissiveIntensity: 1 });
  const fotones = copias(tl.guardar, juntar([[new THREE.SphereGeometry(0.11, 14, 10)], [new THREE.CylinderGeometry(0.004, 0.06, 0.42, 7), [-0.1, 0.24, 0], [0, 0, 0.39]]]), foton, 9, tl.raiz);
  const matE = tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 });
  const electrones = fila(tl, codos([[X + 1.5, 0.4, 0.7], [X + 1.5, 1.6, 0.7], [5.6, 1.6, 0.7], [5.6, -1.2, 0.7], [6.2, -1.2, 0.7], [6.2, -2.28, 0.7], [X + 1.5, -2.28, 0.7], [X + 1.5, -1.75, 0.7]], 0.24), 12, matE, { r: 0.13 });
  rotulo(tl, 'la luz libera electrones', X - 0.4, 2.25, { prio: 2 });
  const ePot = rotulo(tl, ' ', X + 0.3, -3.1, { prio: 3, extra: COLOR_FUERTE });

  /* ---------- controles ---------- */
  let nublado = false, ultimo = SALE, listo = false, reloj = 0, horaAntes = null;
  const rep = reproductor({ pasos: [{ t: 'Mañana', dur: 7 }, { t: 'Tarde', dur: 7 }], accion: { texto: 'Pasar el día', icono: IC.play } });
  const graf = graficoVivo(app, { titulo: 'Potencia durante el día', ejeX: 'hora', ejeY: 'W', x: [SALE, SE_PONE], y: [0, 500], series: [{ nombre: 'potencia', color: '#F08A24' }], unidad: 'W', decimales: 0, puedeExplorar: () => !rep.estado().andando });
  const des = deslizador({ etiqueta: 'Hora del día', min: SALE, max: SE_PONE, paso: 0.5, valor: SALE, texto: txHora, alCambiar: (v) => rep.fijar(v - SALE) });
  app.panel.append(
    texto('Un <b>panel fotovoltaico</b> está hecho de silicio. La luz libera electrones y el campo eléctrico del panel los empuja hacia el cable.'),
    des, h('div', { 'data-dock': '' }, rep),
    h('div', { 'data-dock': '' }, interruptor('Nublado', false, (v) => { nublado = v; horaAntes = null; graf.limpiar(); ultimo = SALE; })),
    texto(`Modelo simple: panel de ejemplo de ${P_PANEL} W (unos 2 m²), sale el sol a las ${SALE}:00, se pone a las ${SE_PONE}:00 y con nubes llega la cuarta parte de la luz.`, 'suave'),
    texto('En el norte de Chile, con cielo despejado casi todo el año, hay de los mejores lugares del mundo para la energía solar.', 'suave'));
  fin.decir('Apriete <b>Pasar el día</b> o mueva la hora. ¿Cuándo produce más el panel?');
  const horaDe = (e) => (e.fin ? SE_PONE : SALE + e.t); // al terminar son las 20:00 justas
  app.extra.vida = { hora: () => horaDe(rep.estado()), potencia: () => potencia(horaDe(rep.estado()), nublado), nublado: () => nublado };

  const ALBA = new THREE.Color('#F2A06A'), BLANCO = new THREE.Color('#FFFFFF'), BASE = new THREE.Color('#0B2550'), LUZ = new THREE.Color('#2E6FC0');
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const hora = horaDe(e), P = potencia(hora, nublado), f = irradiancia(hora, false) / 1000;
      const a = Math.PI * (1 - (hora - SALE) / (SE_PONE - SALE));
      sol.position.set(PX + 3.0 * Math.cos(a), -0.35 + 3.54 * Math.sin(a), -0.5);
      matSol.color.copy(ALBA).lerp(BLANCO, Math.min(1, 2 * Math.sin(a))); // más rojizo cuando está bajo
      nubes.visible = nublado;
      celda.emissive.copy(BASE).lerp(LUZ, P / P_PANEL);
      const n = Math.round(9 * P / P_PANEL);
      fotones.poner((i) => { if (i >= n) return null; const t = (reloj * 0.8 + azar(i, 2)) % 1; return [X - 2.0 + i * 0.46 + 0.4 * (1 - t), 1.95 - 1.75 * t, 0.6, 1]; });
      electrones.poner(reloj * 0.18 * (0.3 + P / P_PANEL), Math.round(12 * P / P_PANEL));
      const b = P / P_PANEL;
      foco.encender(b);
      const h10 = Math.round(hora * 20);
      if (horaAntes !== h10) {
        horaAntes = h10;
        escribir(tl, eHora, `${txHora(hora)} · ${f === 0 ? 'sin sol' : nublado ? 'nublado' : 'despejado'}`);
        escribir(tl, ePot, `potencia: ${Math.round(P)} W`);
        escribir(tl, eEnergia, `energía acumulada: ${dec(energiaHasta(hora, nublado))} kWh`);
      }
      des.poner(Math.round(hora * 2) / 2);
      const q = des.querySelector('.dk-v'); if (q && q.textContent !== txHora(hora)) q.textContent = txHora(hora);
      // el gráfico: si se saltó o se retrocedió, se vuelve a dibujar desde la salida del sol
      if (hora < ultimo - 1e-6 || hora - ultimo > 0.4) { graf.limpiar(); for (let s = SALE; s < hora; s += 0.25) graf.poner(s, [potencia(s, nublado)]); }
      graf.poner(hora, [P]); ultimo = hora;
      if (e.fin && !listo) { listo = true; fin.preguntar('transforma'); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
      if (espera > 0) { espera += dt; if (espera > 3 && e.fin) { espera = 0; fin.preguntar('noche'); } }
    },
    caja: () => caja,
    salir() { graf.quitar(); K.dispose(); tl.salir(); fin.quitar(); },
  };
}
