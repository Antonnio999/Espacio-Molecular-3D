// OA 9 · El panel fotovoltaico: un día completo (6:00 a 20:00), con o sin nubes, y un corte del silicio donde la luz
// suelta electrones. La potencia sale del modelo de energia_calc.js.
import * as THREE from 'three';
import { h, reproductor, interruptor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, dec, v3 } from './taller.js';
import { montar, azar } from './reac_comun.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { SALE, SE_PONE, P_PANEL, potencia, irradiancia, energiaHasta, txHora } from './energia_calc.js';

const SUELO = -2.9;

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
  tl.caja(6.6, 0.4, 2, tl.mat({ color: '#C9A96A', roughness: 1 }), -3.6, SUELO - 0.2, 0);
  const sol = tl.bola(0.55, tl.mat({ color: '#FFC928', emissive: new THREE.Color('#FFB000'), emissiveIntensity: 0.9 }), 0, 0, -0.5);
  const arco = tl.toro(3.0, 0.025, tl.mat({ color: '#D9C27A' }), -3.6, -0.35, -0.8, tl.raiz, Math.PI);
  arco.scale.y = 1.25;
  const nubes = new THREE.Group(); tl.raiz.add(nubes);
  const gris = tl.mat({ color: '#AEB6C4', roughness: 1, transparent: true, opacity: 0.92 });
  [[-4.9, 2.2], [-3.6, 2.65], [-2.3, 2.2], [-4.2, 2.35], [-2.9, 2.4]].forEach(([x, y]) => tl.bola(1, gris, x, y, 0.3, nubes).scale.set(0.85, 0.5, 0.45));
  // el panel inclinado sobre su soporte
  const panel = new THREE.Group(); panel.position.set(-3.6, SUELO + 1.25, 0.2); panel.rotation.x = -0.75; tl.raiz.add(panel);
  tl.caja(3.1, 2.0, 0.12, tl.mat({ color: '#C9D1DE', metalness: 0.7 }), 0, 0, 0, panel);
  const celda = tl.mat({ color: '#163A6B', metalness: 0.4, roughness: 0.25, emissive: new THREE.Color('#0B2550') });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) tl.caja(0.46, 0.44, 0.04, celda, -1.25 + i * 0.5, -0.72 + j * 0.48, 0.08, panel);
  tl.cil(0.1, 1.1, tl.mat({ color: '#8A93A3' }), -3.6, SUELO + 0.55, -0.1);
  const eHora = rotulo(tl, ' ', -3.6, 4.05, { prio: 3, extra: COLOR_FUERTE });
  const eEnergia = rotulo(tl, ' ', -3.6, SUELO - 0.75, { prio: 2 });

  /* ---------- corte del silicio ---------- */
  const X = 3.3;
  tl.caja(4.4, 0.95, 1.0, tl.mat({ color: '#5E86B8', roughness: 0.6 }), X, -0.2, 0);
  tl.caja(4.4, 0.95, 1.0, tl.mat({ color: '#8A5E8E', roughness: 0.6 }), X, -1.15, 0);
  const metal = tl.mat({ color: '#C9D1DE', metalness: 0.8, roughness: 0.3 });
  [-1.5, -0.5, 0.5, 1.5].forEach((dx) => tl.caja(0.18, 0.14, 1.02, metal, X + dx, 0.34, 0));
  tl.caja(4.4, 0.14, 1.02, metal, X, -1.7, 0);
  // del panel al corte: acercamiento
  const guia = tl.mat({ color: '#9AA6B8' });
  tl.varilla(v3(-2.4, SUELO + 1.9, 0.2), v3(X - 2.3, 0.28, 0.2), 0.025, guia);
  tl.varilla(v3(-2.4, SUELO + 0.9, 0.6), v3(X - 2.3, -1.6, 0.4), 0.025, guia);
  rotulo(tl, 'silicio tipo n', X - 1.0, -0.2, { z: 0.8, prio: 2 });
  rotulo(tl, 'silicio tipo p', X - 1.0, -1.15, { z: 0.8, prio: 2 });
  // circuito: de arriba a la ampolleta y de vuelta abajo
  const cable = tl.mat({ color: '#5B667A' });
  const ruta = [[X + 1.5, 0.4, 0.55], [X + 1.5, 1.6, 0.55], [X + 2.9, 1.6, 0.55], [X + 2.9, -2.3, 0.55], [X + 1.5, -2.3, 0.55], [X + 1.5, -1.75, 0.55]];
  for (let i = 0; i < ruta.length - 1; i++) tl.varilla(v3(...ruta[i]), v3(...ruta[i + 1]), 0.06, cable);
  const luz = tl.mat({ color: '#D8D2B8', emissive: new THREE.Color('#000000'), roughness: 0.2 });
  tl.bola(0.45, luz, X + 2.9, -0.35, 0.55);
  tl.cil(0.22, 0.35, metal, X + 2.9, -0.88, 0.55);
  const foton = tl.mat({ color: '#FFC928', emissive: new THREE.Color('#FFB000'), emissiveIntensity: 1 });
  const fotones = Array.from({ length: 9 }, () => { const g = new THREE.Group(); tl.raiz.add(g); tl.bola(0.11, foton, 0, 0, 0, g); tl.varilla(v3(0, 0, 0), v3(-0.14, 0.34, 0), 0.035, foton, g); return g; });
  const matE = tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 });
  const electrones = Array.from({ length: 12 }, () => tl.bola(0.13, matE, 0, 0, 0.6));
  rotulo(tl, 'la luz libera electrones', X - 0.4, 2.25, { prio: 2 });
  const ePot = rotulo(tl, ' ', X + 0.3, -3.1, { prio: 3, extra: COLOR_FUERTE });

  const pts = ruta.map((p) => v3(...p));
  const largos = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = largos.reduce((a, b) => a + b, 0);
  const enRuta = (f, o) => { let s = f * total, j = 0; while (j < largos.length - 1 && s > largos[j]) s -= largos[j++]; return o.lerpVectors(pts[j], pts[j + 1], Math.min(1, s / largos[j])); };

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

  const tmp = new THREE.Vector3();
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const hora = horaDe(e), P = potencia(hora, nublado), f = irradiancia(hora, false) / 1000;
      const a = Math.PI * (1 - (hora - SALE) / (SE_PONE - SALE));
      sol.position.set(-3.6 + 3.0 * Math.cos(a), -0.35 + 3.75 * Math.sin(a), -0.5);
      nubes.visible = nublado;
      celda.emissive.set('#0B2550').lerp(new THREE.Color('#2E6FC0'), P / P_PANEL);
      const n = Math.round(9 * P / P_PANEL);
      fotones.forEach((g, i) => {
        const t = (reloj * 0.8 + azar(i, 2)) % 1;
        g.visible = i < n;
        g.position.set(X - 2.0 + i * 0.46 + 0.4 * (1 - t), 1.95 - 1.75 * t, 0.6);
      });
      const ne = Math.round(12 * P / P_PANEL);
      electrones.forEach((m, i) => { m.visible = i < ne; if (m.visible) m.position.copy(enRuta((reloj * 0.18 * (0.3 + P / P_PANEL) + i / 12) % 1, tmp)).add(v3(0, 0, 0.1)); });
      const b = P / P_PANEL;
      luz.color.set(b > 0.02 ? '#FFE9A0' : '#D8D2B8'); luz.emissive.set('#000000').lerp(new THREE.Color('#F2B400'), b);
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
    salir() { graf.quitar(); tl.salir(); fin.quitar(); },
  };
}
