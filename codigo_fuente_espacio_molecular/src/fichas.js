// Fichas de información para átomos y moléculas del mundo
import * as THREE from 'three';
import { EL, configuracion, configAbreviada, electronesValencia, valencia, esMetal, infoMol } from './quimica.js';
import { formulaHTML, num, cargaTexto } from './ui.js';

export function filas(pares) {
  return '<dl class="fl">' + pares.filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '</dl>';
}

export function htmlElemento(s) {
  const e = EL[s];
  const conf = configuracion(e.z);
  const ve = electronesValencia(s);
  return filas([
    ['Número atómico', e.z],
    ['Masa atómica', e.m ? `${num(e.m, 3)} u` : '—'],
    ['Grupo · período', `${e.g ?? '—'} · ${e.p}`],
    ['Tipo', e.serie],
    ['Estado a 25 °C', e.est],
    ['Configuración', configAbreviada(conf)],
    ve != null ? ['Electrones de valencia', ve] : null,
    valencia(s) != null ? ['Enlaces que suele formar', valencia(s)] : null,
    ['Electronegatividad', e.en != null ? num(e.en) : '—'],
  ]);
}

export function mostrarFichaMundo(app, mundo, a, extra = {}) {
  if (!a || !mundo.atomos.includes(a)) { app.ficha.ocultar(); return; }
  const c = mundo.compDe(a);
  const E = EL[a.s];
  const el = mundo.electrones(a);
  const descAtomo = `${E.n}${a.q ? ` (ion ${a.s}${cargaTexto(a.q)})` : ''}: ${el.lp ? `${el.lp} par${el.lp > 1 ? 'es' : ''} libre${el.lp > 1 ? 's' : ''}` : 'sin pares libres'}${el.libres ? `, ${el.libres} ${el.libres > 1 ? 'electrones' : 'electrón'} sin compartir` : ''}.`;
  const acciones = [];
  if (c.atomos.length === 1) {
    app.ficha.mostrar({
      titulo: `${E.n} <span class="sim">${a.s}${cargaTexto(a.q)}</span>`,
      html: htmlElemento(a.s) + `<p class="nota">${el.libres ? `Tiene ${el.libres} ${el.libres > 1 ? 'electrones' : 'electrón'} disponible${el.libres > 1 ? 's' : ''} para enlazarse (puntos amarillos en la vista de electrones).` : 'No tiene electrones disponibles para enlazarse.'}</p>`,
      acciones: extra.acciones || [],
    });
    return;
  }
  const info = mundo.infoComp(c);
  const cuenta = Object.entries(info.cuenta).map(([s, n]) => `${n} ${EL[s].n.toLowerCase()}`).join(', ');
  const enl = Object.entries(info.enlaces).map(([k, n]) => `${n} ${k}`).join('<br>');
  const m = infoMol(info.formula, info.carga);
  app.ficha.mostrar({
    titulo: `${info.nombre || (c.ionica ? 'Compuesto iónico' : info.carga ? 'Ion' : 'Molécula')} <span class="sim">${formulaHTML(info.formulaVis)}</span>`,
    html: filas([
      ['Átomos', cuenta],
      ['Masa molar', `${num(info.masa, 2)} g/mol`],
      info.geometria ? ['Geometría', info.geometria] : null,
      info.polar != null ? ['Polaridad', info.polar ? 'Polar (tiene un lado δ− y otro δ+)' : 'Apolar (las cargas se compensan)'] : null,
      c.ionica ? ['Tipo', 'Compuesto iónico: iones unidos por atracción eléctrica'] : null,
      ['Enlaces', enl || '—'],
    ]) + (m ? `<p class="nota">${m.d}</p><p class="vida"><b>En la vida real:</b> ${m.v}</p>` : '') + `<p class="nota">Átomo tocado: ${descAtomo}</p>` + (info.incompleta ? '<p class="nota alerta">Aún quedan electrones sin compartir: la molécula puede seguir creciendo.</p>' : ''),
    acciones: extra.acciones || [],
  });
}

export function centroDe(mundo) {
  const b = mundo.caja();
  return b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3());
}
