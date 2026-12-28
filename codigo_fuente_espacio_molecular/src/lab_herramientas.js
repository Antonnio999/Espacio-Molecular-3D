// Laboratorio libre: buscador que arma la molécula y botón "¿Qué construí?"
import { h, aviso, formulaHTML } from './ui.js';
import { EL, MOLECULAS, contar, formulaTexto, formulaVis, esMetal } from './quimica.js';
import { filas } from './fichas.js';
import { compuestoArmado } from './modos/escenas/nomenclatura_calc.js';

const sin = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const plano = (f) => f.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, '');
// otros nombres con que se pide una sustancia en la vida diaria
export const ALIAS = {
  h2o2: ['agua oxigenada'], nacl: ['sal', 'sal de mesa', 'sal comun'], etanol: ['alcohol', 'alcohol etilico'], acetico: ['vinagre'],
  glucosa: ['azucar'], ch4: ['gas natural'], naoh: ['soda caustica', 'sosa'], caco3: ['tiza', 'marmol', 'caliza', 'conchas'],
  nahco3: ['bicarbonato', 'polvo de hornear'], naclo: ['cloro de limpieza', 'hipoclorito'], hcl: ['acido clorhidrico', 'acido muriatico'],
  c3h8: ['gas de cilindro'], c4h10: ['gas licuado'], co2: ['gas carbonico'], c2h2: ['gas de soldar'], urea: ['abono'], li2co3: ['litio'],
};

export function buscarMolecula(texto, redes = []) {
  const q = sin(texto.trim()).replace(/\s+/g, ' ');
  if (!q) return [];
  const todo = [
    ...MOLECULAS.map(m => ({ k: m.k, n: m.n, f: m.f, nombres: [sin(m.n), sin(plano(m.f)), ...(ALIAS[m.k] || [])] })),
    ...redes.map(([n, armar, d]) => ({ n, f: '', d, armar, nombres: [sin(n), sin(`red de ${n}`)] })),
  ];
  const nota = (x) => {
    if (x.nombres.includes(q)) return 0;
    if (x.nombres.some(t => t.startsWith(q))) return 1;
    if (x.nombres.some(t => t.split(/[\s()]+/).some(p => p.startsWith(q)))) return 2;
    return q.length > 2 && x.nombres.some(t => t.includes(q)) ? 3 : 9;
  };
  return todo.map(x => [nota(x), x]).filter(([p]) => p < 9)
    .sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length).slice(0, 6).map(([, x]) => x);
}

export function buscadorArmar(alElegir, redes) {
  let res = [], sel = 0;
  const lista = h('div', { class: 'lb-lista', role: 'listbox', hidden: true });
  const campo = h('input', {
    type: 'search', class: 'lb-campo', placeholder: 'Armar: glucosa, etanol, CO2…', 'aria-label': 'Buscar una molécula para armarla',
    autocomplete: 'off', spellcheck: 'false',
  });
  const cerrar = () => { lista.hidden = true; };
  const elegir = (x) => { campo.value = ''; res = []; cerrar(); campo.blur(); alElegir(x); };
  const pintar = () => {
    lista.innerHTML = '';
    if (!campo.value.trim()) { cerrar(); return; }
    if (!res.length) lista.append(h('p', { class: 'ptxt suave' }, 'No está en la biblioteca. Puede armarla átomo por átomo.'));
    else lista.append(...res.map((x, i) => h('button', { class: 'lb-op', role: 'option', 'aria-selected': String(i === sel), onpointerdown: (e) => e.preventDefault(), onclick: () => elegir(x) },
      h('b', { html: x.f ? formulaHTML(x.f) : 'Red' }), h('span', {}, x.n))));
    lista.hidden = false;
  };
  campo.addEventListener('input', () => { res = buscarMolecula(campo.value, redes); sel = 0; pintar(); });
  campo.addEventListener('focus', pintar);
  campo.addEventListener('blur', cerrar);
  campo.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { campo.value = ''; res = []; cerrar(); campo.blur(); }
    else if (e.key === 'Enter' && res[sel]) elegir(res[sel]);
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && res.length) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : res.length - 1)) % res.length; pintar(); }
  });
  return h('div', { class: 'lb-buscar' }, campo, lista);
}

/* ---------- ¿Qué construí? ---------- */
// Huella de cómo están unidos los átomos (sin mirar el orden de cada enlace), para reconocer isómeros
function huella(simbolos, enlaces) {
  const vec = simbolos.map(() => []);
  enlaces.forEach(([i, j]) => { vec[i].push(j); vec[j].push(i); });
  const resumir = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x.toString(36); };
  let marca = simbolos.slice();
  for (let r = 0; r < 4; r++) marca = marca.map((m, i) => resumir(`${m}(${vec[i].map(j => marca[j]).sort().join(',')})`));
  return marca.sort().join('|');
}
const cargaDe = (m) => m.at.reduce((s, a) => s + (a[4] || 0), 0);

// { nombre, nota } de un compuesto del espacio
function nombrar(c) {
  if (c.atomos.length === 1) return { nombre: `${EL[c.atomos[0].s].n} (átomo suelto)`, nota: '' };
  if (c.atomos.length > 40) return { nombre: 'Red de átomos', nota: 'Es un sólido que se repite en 3D: la fórmula solo cuenta los átomos dibujados.' };
  const iguales = MOLECULAS.filter(m => formulaTexto(contar(m.at.map(a => a[0]))) === c.formula && (c.ionica || cargaDe(m) === c.carga));
  if (!iguales.length) return { nombre: c.nombre || null, nota: '' };
  if (c.ionica) return { nombre: c.nombre || iguales[0].n, nota: '' };
  const idx = new Map(c.atomos.map((a, i) => [a, i]));
  const mia = huella(c.atomos.map(a => a.s), c.enlaces.map(e => [idx.get(e.a), idx.get(e.b)]));
  const igual = iguales.find(m => huella(m.at.map(a => a[0]), m.b) === mia);
  if (igual) return { nombre: igual.n, nota: '' };
  return { nombre: null, nota: `Tiene la misma fórmula que “${iguales[0].n}”, pero los átomos están unidos en otro orden: sería otra sustancia (un <b>isómero</b>).` };
}

export function tipoPredominante(c) {
  const n = { ion: 0, met: 0, polar: 0, apolar: 0 };
  for (const e of c.enlaces) {
    if (e.t === 'ion') { n.ion++; continue; }
    if (esMetal(e.a.s) && esMetal(e.b.s)) { n.met++; continue; }
    const x = EL[e.a.s].en, y = EL[e.b.s].en;
    n[x != null && y != null && Math.abs(x - y) < 0.4 ? 'apolar' : 'polar']++;
  }
  const cov = n.polar + n.apolar;
  if (!c.enlaces.length) return { corto: 'Sin enlaces', detalle: 'Un átomo solo no forma enlaces: acérquele otro.' };
  if (n.ion) return { corto: 'Iónico', detalle: cov ? `Son iones que se atraen. Además hay ${cov} enlace${cov > 1 ? 's' : ''} covalente${cov > 1 ? 's' : ''} dentro de los iones de varios átomos.` : 'Un metal cede electrones a un no metal: quedan iones de carga opuesta que se atraen.' };
  if (n.met > cov) return { corto: 'Metálico', detalle: 'Átomos de metal que comparten un “mar” de electrones.' };
  const reparto = `${n.polar} polar${n.polar === 1 ? '' : 'es'} y ${n.apolar} apolar${n.apolar === 1 ? '' : 'es'}`;
  if (n.polar > n.apolar) return { corto: 'Covalente polar', detalle: `Los átomos comparten electrones de forma dispareja (${reparto}).` };
  if (n.apolar > n.polar) return { corto: 'Covalente apolar', detalle: `Los átomos comparten electrones de forma pareja (${reparto}).` };
  return { corto: 'Covalente: polar y apolar por igual', detalle: `Hay ${reparto}.` };
}

const sinLibres = (mundo, c) => !c.atomos.some(a => mundo.electrones(a).libres > 0);

export function queConstrui(app, mundo) {
  if (!mundo.atomos.length) { aviso('El espacio está vacío: arme algo y vuelva a tocar el botón.', 'info'); return; }
  mundo.compDe(mundo.atomos[0]); // deja al día los compuestos
  const elegido = mundo.sel && mundo.atomos.includes(mundo.sel) ? mundo.compDe(mundo.sel) : (mundo.comps.length === 1 ? mundo.comps[0] : null);
  if (!elegido) {
    const orden = [...mundo.comps].sort((a, b) => b.atomos.length - a.atomos.length);
    app.ficha.mostrar({
      titulo: '¿Qué construí?',
      html: `<p class="nota">Hay ${orden.length} piezas en el espacio. Toque una y vuelva a apretar el botón para ver su detalle.</p>`
        + '<table class="tablita"><thead><tr><th>Nombre</th><th>Fórmula</th><th>Enlace</th></tr></thead><tbody>'
        + orden.slice(0, 10).map(c => `<tr><td>${nombrar(c).nombre || 'Sin nombre aquí'}</td><td>${formulaHTML(formulaVis(c.formula, c.carga))}</td><td>${tipoPredominante(c).corto}</td></tr>`).join('')
        + '</tbody></table>' + (orden.length > 10 ? `<p class="nota">Y ${orden.length - 10} piezas más.</p>` : ''),
    });
    return;
  }
  const c = elegido, nom = nombrar(c), tipo = tipoPredominante(c), info = mundo.infoComp(c);
  const lista = Object.entries(info.enlaces).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v} × ${k}`).join('<br>');
  // los nombres según los tres sistemas (OA 19), si lo armado es un compuesto de los que la app sabe nombrar
  const idx = new Map(c.atomos.map((a, i) => [a, i]));
  const comp = nom.nota ? null : compuestoArmado({ simbolos: c.atomos.map(a => a.s), enlaces: c.enlaces.map(e => [idx.get(e.a), idx.get(e.b)]), ionica: c.ionica, carga: c.carga });
  const sistemas = comp ? [['Tradicional', comp.nombres.tradicional], ['Stock', comp.nombres.stock], ['Sistemática', comp.nombres.sistematica]].filter(([, n]) => n) : [];
  const nombre = nom.nombre || (comp && (comp.comun || (sistemas[0] && sistemas[0][1])));
  app.ficha.mostrar({
    titulo: '¿Qué construí?',
    html: filas([
      ['Nombre', nombre ? `<b>${nombre}</b>` : 'No está en la biblioteca de la app'],
      sistemas.length ? ['Nombres (OA 19)', sistemas.map(([s, n]) => `<small>${s}:</small> ${n}`).join('<br>')] : null,
      ['Fórmula', formulaHTML(info.formulaVis)],
      ['Enlace predominante', `<b>${tipo.corto}</b>`],
      info.polar != null ? ['Molécula', info.polar ? 'Polar' : 'Apolar'] : null,
      lista ? ['Enlaces', lista] : null,
    ]) + `<p class="nota">${tipo.detalle}</p>` + (nom.nota ? `<p class="nota">${nom.nota}</p>` : '')
      + (c.atomos.length > 1 && !c.ionica && !sinLibres(mundo, c) ? '<p class="nota alerta">Quedan electrones sin compartir: todavía no es una molécula estable.</p>' : ''),
    acciones: sistemas.length ? [['Practicar en Compuestos y nomenclatura', () => app.irModo('nomenclatura', 'nombres'), 'mini']] : [],
  });
}
