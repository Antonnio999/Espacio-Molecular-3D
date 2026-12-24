// Vista comparativa de los 4 lugares: universo, cuerpo humano, aire y corteza terrestre
import { h, num, formulaHTML } from '../../ui.js';
import { pegarSobreBarra } from '../comun.js';
import { EL, colorDe } from '../../quimica.js';

const SEGUIR = ['H', 'O', 'C', 'N', 'Si'];
const MANDA = { universo: 'Abunda más el hidrógeno', cuerpo: 'Abundan más el hidrógeno y el oxígeno (agua)', aire: 'Abunda más el nitrógeno (N₂)', corteza: 'Abunda más el oxígeno, unido a rocas' };

// datos: el mismo DATOS de la sección · lugares: [[id, nombre]] · alIr(id): abrir ese lugar
export function tableroLugares(app, datos, lugares, alIr) {
  let seguido = null;
  const cols = h('div', { class: 'cp-cols' });
  const chips = SEGUIR.map(s => h('button', {
    class: 'chip cp-chip', 'aria-pressed': 'false',
    onclick: () => { seguido = seguido === s ? null : s; pintar(); },
  }, h('i', { style: { background: colorDe(s) } }), EL[s].n));
  const nota = h('p', { class: 'cp-nota' });
  for (const [id, nombre] of lugares) {
    const d = datos[id];
    const filas = d.items.slice(0, 6).map(([s, pct, txt, el]) => {
      const sim = el || s;
      const f = h('div', { class: 'cp-fila' },
        h('span', { class: 'cp-sim', html: formulaHTML(s) }),
        h('span', { class: 'cp-barra' }, h('i', { style: { width: `${Math.max(1, pct)}%`, background: colorDe(sim) } })),
        h('b', { class: 'cp-v' }, txt || `${num(pct, 1)} %`));
      f.dataset.el = sim === 'C' && s === 'CO₂' ? 'C O' : sim;
      return f;
    });
    cols.append(h('div', { class: 'cp-col' },
      h('h4', {}, nombre), h('small', {}, d.base.replace(/^De cada/, 'De cada')),
      h('div', { class: 'cp-filas' }, ...filas),
      h('p', { class: 'cp-manda' }, MANDA[id]),
      h('button', { class: 'btn mini', onclick: () => alIr(id) }, 'Ver en 3D')));
  }
  const el = h('section', { class: 'tablero cp', 'aria-label': 'Comparación de los cuatro lugares' },
    h('div', { class: 'tb-cab' }, h('div', {}, h('h3', {}, '¿Qué elemento abunda más en cada lugar?'), h('p', {}, 'Toque un elemento para seguirlo en los cuatro lugares.'))),
    h('div', { class: 'cp-chips' }, ...chips), cols, nota);

  function pintar() {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(SEGUIR[i] === seguido)));
    cols.querySelectorAll('.cp-fila').forEach(f => {
      const esta = seguido && f.dataset.el.split(' ').includes(seguido);
      f.classList.toggle('resalta', !!esta); f.classList.toggle('apaga', !!seguido && !esta);
    });
    const falta = seguido ? lugares.filter(([id]) => !datos[id].items.some(([s, , , e]) => (e || s) === seguido)).map(([, n]) => n.toLowerCase()) : [];
    nota.textContent = seguido && falta.length
      ? `${EL[seguido].n} no aparece entre los principales de: ${falta.join(', ')}.`
      : 'Ojo: universo y cuerpo cuentan átomos, el aire cuenta moléculas y la corteza mide masa. Compare qué elemento abunda más en cada lugar, no los números entre sí.';
  }
  pintar();
  return pegarSobreBarra(app, el);
}
