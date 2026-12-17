// OA 15 · La Tierra y los seres vivos: los mismos elementos, en proporciones distintas.
// Barras pareadas (porcentaje en masa) de la corteza, el océano o el aire junto a las del cuerpo humano.
import * as THREE from 'three';
import { h, segmentado } from '../../ui.js';
import { texto } from '../comun.js';
import { cierre, cajaDe } from './taller.js';
import { montar, atomo, enTramo } from './reac_comun.js';
import { rotulo, escribir } from './estequio_comun.js';
import { ELEMENTOS_BARRA, COMPOSICION, valorBarra } from './atomos_datos.js';

const COLOR = { corteza: '#8A5A2E', oceano: '#1F5FB0', aire: '#4C7586', cuerpo: '#B8343A' };
const LUGARES = [['corteza', 'Corteza'], ['oceano', 'Océano'], ['aire', 'Aire']];
const IDEA = {
  corteza: 'En la corteza mandan el <b>oxígeno</b>, el <b>silicio</b> y los metales: forman rocas y minerales. Hay muy poco carbono.',
  oceano: 'El océano es sobre todo <b>agua</b>: oxígeno e hidrógeno. Lo que falta para llegar a 100 son las sales disueltas.',
  aire: 'El aire es sobre todo <b>N₂</b> y <b>O₂</b>. El carbono está como CO₂, en muy poca cantidad.',
};
export const cifraPct = (v) => (v === 0 ? '0 %' : v < 0.1 ? '<0,1 %' : `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`);
const BASE = -2.5, ALTO = 4.3, TOPE = 90, PASO = 1.5;

export function escenaTierra(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-6.8, -3.9, 6.8, 3.8), [0, 0.06, 1], 35);
  const fin = cierre(app, 'vida/tierra', [
    { id: 'oxigeno', q: '¿Qué elemento es muy abundante en la corteza y también en el ser humano?', op: ['El oxígeno', 'El carbono', 'El silicio'], ok: 0,
      si: 'Está en el agua, en las rocas y en casi todas las moléculas de los seres vivos.', no: 'Compare las dos barras de cada elemento: ¿cuál es alta en las dos?' },
    { id: 'carbono', q: 'El carbono es cerca del 18 % del cuerpo. ¿Cuánto hay en la corteza?', op: ['Muy poco, menos de 0,1 %', 'Lo mismo que en el cuerpo', 'Más de la mitad'], ok: 0,
      si: 'Los seres vivos concentran el carbono: lo sacan del aire y se lo pasan unos a otros.', no: 'Elija “Corteza” y mire la barra café del carbono.' },
  ], { unaVez: true });

  const mats = { cuerpo: tl.mat({ color: COLOR.cuerpo, roughness: 0.5 }), lugar: tl.mat({ color: COLOR.corteza, roughness: 0.5 }) };
  tl.caja(14, 0.08, 1.2, tl.mat({ color: '#8C9BB8' }), 0, BASE - 0.05, 0);
  const columnas = ELEMENTOS_BARRA.map((el, i) => {
    const x = (i - 4) * PASO;
    const a = tl.caja(0.55, 1, 0.55, mats.lugar, x - 0.31, BASE, 0), b = tl.caja(0.55, 1, 0.55, mats.cuerpo, x + 0.31, BASE, 0);
    if (el === 'otros') rotulo(tl, 'otros', x, BASE - 0.55, { prio: 2 });
    else { const at = atomo(el, 0.38); at.position.set(x, BASE - 0.55, 0); tl.raiz.add(at); }
    const eL = rotulo(tl, ' ', x, 0, { prio: 2, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
    const eC = rotulo(tl, ' ', x, 0, { prio: 2, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });
    return { el, a, b, eL, eC, de: [0, 0], ahora: [0, 0] };
  });
  const titulo = rotulo(tl, ' ', 0, 3.45, { prio: 3 });
  const leyL = rotulo(tl, ' ', -2.6, -3.55, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.corteza, borde: COLOR.corteza } });
  rotulo(tl, 'ser humano (barra derecha)', 2.6, -3.55, { prio: 3, extra: { color: '#FFFFFF', fondo: COLOR.cuerpo, borde: COLOR.cuerpo } });

  let lugar = 'corteza', t = 0, listo = false;
  const idea = h('p', { class: 'ptxt', html: IDEA.corteza });
  app.panel.append(
    texto('¿De qué elementos están hechos el planeta y nuestro cuerpo? Porcentaje <b>en masa</b>: de cada 100 g, cuántos son de ese elemento.'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Comparar con'), segmentado(LUGARES, lugar, (v) => poner(v))),
    idea,
    texto('En el ser humano, <b>O, C, H y N</b> suman cerca del 96 %: son los principales <b>bioelementos</b>. Cifras redondeadas.', 'suave'));

  function poner(v) {
    lugar = v; t = 0; listo = false;
    columnas.forEach((c) => { c.de = [...c.ahora]; });
    mats.lugar.color.set(COLOR[v]);
    const extra = { color: '#FFFFFF', fondo: COLOR[v], borde: COLOR[v] };
    leyL.userData.extra = extra; leyL.userData.texto = null;
    escribir(tl, leyL, `${COMPOSICION[v].n.toLowerCase()} (barra izquierda)`);
    columnas.forEach((c) => { c.eL.userData.extra = extra; c.eL.userData.texto = null; escribir(tl, c.eL, cifraPct(valorBarra(v, c.el))); escribir(tl, c.eC, cifraPct(valorBarra('cuerpo', c.el))); });
    escribir(tl, titulo, `${COMPOSICION[v].n} y ser humano: % en masa`);
    idea.innerHTML = IDEA[v];
    fin.decir(`<b>${COMPOSICION[v].n}</b> comparada con el <b>ser humano</b>. ¿Qué elementos se repiten?`);
    if (app.despertar) app.despertar(1500);
  }
  poner(lugar);
  app.extra.vida = { lugar: () => lugar, valor: (el) => valorBarra(lugar, el), listo: () => listo };

  return {
    actualizar(dt) {
      t += Math.min(dt, 1 / 20);
      const k = enTramo(t, 0, 0.9);
      columnas.forEach((c) => {
        const metas = [valorBarra(lugar, c.el), valorBarra('cuerpo', c.el)];
        const altos = metas.map((v, i) => { c.ahora[i] = c.de[i] + (v - c.de[i]) * k; return c.ahora[i] <= 0 ? 0.001 : Math.max(0.04, (c.ahora[i] / TOPE) * ALTO); });
        [c.a, c.b].forEach((m, i) => { m.scale.y = altos[i]; m.position.y = BASE + altos[i] / 2; });
        const y = BASE + Math.max(...altos);
        c.eC.position.y = y + 0.4; c.eL.position.y = y + 0.96;
      });
      if (!listo && t > 2.2) { listo = true; fin.preguntar(lugar === 'corteza' ? 'oxigeno' : 'carbono'); }
    },
    caja: () => cajaDe(-6.8, -3.9, 6.8, 3.8),
    salir() { tl.salir(); fin.quitar(); },
  };
}
