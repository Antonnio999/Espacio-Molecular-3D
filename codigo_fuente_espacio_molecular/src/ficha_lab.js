// La ficha del Laboratorio libre (1.6.0): a la vista, solo lo que sirve para construir; lo demás, detrás de «Ver ficha completa» y «Leer más».
// Va encima de la escena: abrirla, desplegarla o cerrarla no mueve la cámara (app.ficha.quieta, en main.js).
import { EL, configuracion, configAbreviada, electronesValencia, valencia, colorDe } from './quimica.js';
import { formulaHTML, num, cargaTexto } from './ui.js';
import { filas } from './fichas.js';
import { estiloSimbolo } from './graficos.js';

const mas = (que, html, clase = '') => `<details class="fl-mas ${clase}"><summary>${que}</summary><div class="fl-cont">${html}</div></details>`;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Lo esencial de un elemento para armar moléculas: su casilla, su número atómico, sus electrones de valencia y cuántos enlaces suele formar */
export function esencial(s, q = 0, nombre = '') {
  const e = EL[s], ve = electronesValencia(s), v = valencia(s), t = estiloSimbolo(colorDe(s));
  return `<div class="fl-atomo"><span class="fl-casilla" aria-hidden="true" style="background:${colorDe(s)};color:${t.color}">${s}</span><div class="fl-datos">${nombre ? `<h3 class="fl-tocado">Átomo tocado: ${nombre}</h3>` : ''}`
    + filas([['Número atómico (Z)', e.z], ['Electrones de valencia', ve ?? 'Varía: es un metal de transición'], ['Enlaces que suele formar', v == null ? '—' : v === 0 ? 'Ninguno: es un gas noble' : v], q ? ['Carga de este ion', cargaTexto(q)] : null]) + '</div></div>';
}
/** Lo demás del elemento, para quien lo pida */
export function completa(s) {
  const e = EL[s];
  return filas([
    ['Masa atómica', e.m ? `${num(e.m, 3)} u` : '—'], ['Grupo · período', `${e.g ?? '—'} · ${e.p}`], ['Tipo', e.serie], ['Estado a 25 °C', e.est],
    ['Configuración', configAbreviada(configuracion(e.z))], ['Electronegatividad', e.en != null ? num(e.en) : '—'],
  ]);
}

/** Qué se armó, en una línea, y qué hay para leer. rec: lo que dijo reconocer_calc.js; info: mundo.infoComp() */
export function queEs(info, rec, ionica) {
  const formula = `<b>${formulaHTML(info.formulaVis)}</b>`;
  const datos = filas([
    ['Átomos', Object.entries(info.cuenta).map(([s, n]) => `${n} ${EL[s].n.toLowerCase()}`).join(', ')],
    ['Masa molar', `${num(info.masa, 2)} g/mol`],
    info.geometria ? ['Geometría', info.geometria] : null,
    info.polar != null ? ['Polaridad', info.polar ? 'Polar (tiene un lado δ− y otro δ+)' : 'Apolar (las cargas se compensan)'] : null,
    ionica ? ['Tipo', 'Compuesto iónico: iones unidos por atracción eléctrica'] : null,
    ['Enlaces', Object.entries(info.enlaces).map(([k, n]) => `${n} ${k}`).join('<br>') || '—'],
  ]);
  const m = rec.mol, sabe = m ? `<p>${m.d}</p><p class="vida"><b>En la vida real:</b> ${m.v}</p>` : '';
  if (rec.estado === 'red') {
    const nota = rec.simple && ionica ? `Red iónica: no hay moléculas sueltas. ${formulaHTML(rec.simple)} es la proporción entre sus iones.` : 'Es una red de átomos: se repite en las tres direcciones y no tiene moléculas sueltas.';
    return { titulo: rec.nombre || 'Red de átomos', formula: rec.simple || info.formulaVis, linea: nota, mas: sabe + (ionica && !rec.simple ? '' : `<p>En el espacio se dibujaron ${plural(info.n, 'átomo', 'átomos')}.</p>`) + (ionica ? datos : '') };
  }
  if (rec.estado === 'catalogo') return { titulo: rec.nombre, formula: info.formulaVis, linea: '', mas: sabe + datos };
  if (rec.estado === 'nombre') return { titulo: rec.nombre, formula: info.formulaVis, linea: '', mas: datos };
  if (rec.estado === 'incompleta') return { titulo: 'Molécula a medio armar', formula: info.formulaVis, linea: `Los átomos están unidos como en “${rec.parecida.n}”, pero todavía les falta compartir electrones. Toque un enlace con la herramienta Enlazar para hacerlo doble o triple.`, alerta: true, mas: datos };
  if (rec.estado === 'armando') return { titulo: info.carga ? 'Ion a medio armar' : 'Molécula a medio armar', formula: info.formulaVis, linea: 'Quedan electrones sin compartir: puede seguir creciendo.', alerta: true, mas: datos };
  if (rec.estado === 'isomero') return { titulo: 'Estructura personalizada', formula: info.formulaVis, linea: `Tiene la misma fórmula que “${rec.parecida.n}”, pero sus átomos están unidos en otro orden: es otra sustancia (un isómero). La app no tiene una ficha para ella.`, mas: datos };
  return { titulo: ionica ? 'Compuesto iónico' : info.carga ? 'Ion' : 'Estructura personalizada', formula: info.formulaVis, linea: `Es una combinación propia, sin una ficha en la app. Su fórmula, contada de sus átomos, es ${formula}.`, mas: datos };
}

export function mostrarFichaLab(app, mundo, a) {
  if (!a || !mundo.atomos.includes(a)) { app.ficha.ocultar(); return; }
  const c = mundo.compDe(a), E = EL[a.s], el = mundo.electrones(a), sola = c.atomos.length === 1;
  const libres = el.libres ? `Le queda${el.libres > 1 ? 'n' : ''} ${plural(el.libres, 'electrón disponible', 'electrones disponibles')} para enlazarse.` : 'No le quedan electrones disponibles para enlazarse.';
  const pares = el.lp ? ` Tiene ${plural(el.lp, 'par libre', 'pares libres')}.` : '';
  const atomo = esencial(a.s, a.q, sola ? '' : E.n.toLowerCase()) + `<p class="fl-libres">${libres}${pares}</p>`, entera = mas('Ver ficha completa', completa(a.s), 'fl-elem');
  if (sola) { app.ficha.mostrar({ titulo: `${E.n} <span class="sim">${a.s}${cargaTexto(a.q)}</span>`, html: `${atomo}<div class="fl-mases">${entera}</div>` }); return; }
  const q = queEs(mundo.infoComp(c), c.rec, c.ionica);
  app.ficha.mostrar({
    titulo: `${q.titulo} <span class="sim">${formulaHTML(q.formula)}</span>`,
    html: (q.linea ? `<p class="nota ${q.alerta ? 'alerta' : ''}">${q.linea}</p>` : '') + `${atomo}<div class="fl-mases">${mas('Leer más', q.mas, 'fl-mol')}${entera}</div>`,
  });
}
