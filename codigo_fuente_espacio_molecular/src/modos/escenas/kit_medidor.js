// Kit de 1.° medio (1.7.0) · Medidores: sonda, balanza y escala. El número vive en la página (se puede leer, escuchar, imprimir y tapar); el 3D
// muestra la aguja y la barra. Un límite pasado cambia el color, la altura de la barra, el símbolo y la palabra: nunca solo el color.
import * as THREE from 'three';
import { h, ponerTexto } from '../../ui.js';
import { medidorAguja, balanzaDigital, cajita, juntar, juntarTonos } from '../../piezas.js';

// Lo que sabe medir una sonda: nombre, unidad, tramo y decimales. Los límites los pone cada escena, con su fuente
export const SONDAS = {
  ph: { nombre: 'pH', unidad: '', min: 0, max: 14, d: 1 }, n: { nombre: 'Nitrógeno', unidad: 'mg/kg', min: 0, max: 60, d: 0 }, o2: { nombre: 'Oxígeno', unidad: '%', min: 0, max: 25, d: 1 },
  humedad: { nombre: 'Humedad', unidad: '%', min: 0, max: 100, d: 0 }, co: { nombre: 'CO', unidad: 'de cada 100', min: 0, max: 100, d: 0 }, uv: { nombre: 'Índice UV', unidad: '', min: 0, max: 14, d: 0 },
  presion: { nombre: 'Presión', unidad: 'atm', min: 0, max: 8, d: 1 }, mn: { nombre: 'Manganeso', unidad: 'mg/L', min: 0, max: 2, d: 2 }, cu: { nombre: 'Cobre', unidad: 'mg/L', min: 0, max: 4, d: 2 },
};
const ESTADOS = { bien: ['✔', 'Bien'], cuidado: ['▲', 'Atención'], peligro: ['▲▲', 'Peligro'] };
export const MEDIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/><path d="M4 20h16"/></svg>';
const cifra = (v, d) => v.toFixed(d).replace('.', ',');

/** En qué estado queda un valor. limite: { sobre, peligro } o { bajo } → 'bien' | 'cuidado' | 'peligro' */
export function estadoDe(v, limite) {
  if (!limite) return 'bien';
  if (limite.peligro !== undefined && v >= limite.peligro) return 'peligro';
  if ((limite.sobre !== undefined && v > limite.sobre) || (limite.bajo !== undefined && v < limite.bajo)) return 'cuidado';
  return 'bien';
}

/** La fila de la página: nombre, número, barra con su límite y estado en palabras */
function fila({ nombre, unidad = '', min = 0, max, d, limite, palabras = {}, texto = cifra }) { // texto: otra manera de escribir el número, como «+3»
  const n = h('b', { class: 'km-n' }), e = h('span', { class: 'km-e' }), i = h('i'), marca = limite ? h('u') : null;
  const barra = h('span', { class: 'km-b', 'aria-hidden': 'true' }, i, marca), el = h('div', { class: 'km', role: 'group', 'aria-label': nombre }, h('span', { class: 'km-t' }, nombre), h('span', { class: 'km-v' }, n, unidad ? h('small', {}, ` ${unidad}`) : null), barra, e);
  if (max === undefined) barra.hidden = true; // solo el número
  const k = (v) => Math.min(1, Math.max(0, (v - min) / (max - min)));
  if (marca) marca.style.left = `${100 * k(limite.sobre !== undefined ? limite.sobre : limite.bajo !== undefined ? limite.bajo : limite.peligro)}%`;
  let antes = null;
  return { el, k, decir: (t) => ponerTexto(e, t), poner(v) {
    if (v === antes) return antes;
    antes = v; const s = estadoDe(v, limite), [sim, pal] = ESTADOS[s];
    ponerTexto(n, texto(v, d)); ponerTexto(e, `${sim} ${palabras[s] || pal}`); el.dataset.estado = s; i.style.width = `${100 * k(v)}%`;
    return s;
  } };
}

const TONO = { bien: '#1F8A57', cuidado: '#D98200', peligro: '#C8323C' };
const armar = (op, g, mover) => {
  const f = fila(op); let valor = null, estado = 'bien';
  const M = { g, el: f.el, nombre: op.nombre, /** otra palabra para el estado de ahora */ decir: f.decir, get valor() { return valor; }, get estado() { return estado; }, poner(v) { if (v === valor) return estado; valor = v; f.poner(v); estado = f.el.dataset.estado; mover(f.k(v), estado); return estado; } };
  return M;
};

/** Sonda de mano con su carátula de aguja y una luz que además sube: que: una de SONDAS. Lo que se pase aparte la cambia */
export function sonda(tl, { que = 'co', x = 0, y = 0, z = 0, escala = 0.8, padre = tl.raiz, ...op }) {
  const S = { ...SONDAS[que], ...op }, m = medidorAguja(tl, { ancho: 1.9, alto: 1.45, x, y: y + 0.8 * escala, z, padre, marcas: 10 });
  m.g.scale.setScalar(escala);
  const luz = tl.mat({ color: TONO.bien, emissive: TONO.bien, emissiveIntensity: 0.5, roughness: 0.4 }), b = tl.malla(tl.guardar(new THREE.CylinderGeometry(0.11, 0.13, 1, 14).translate(0, 0.5, 0)), luz, 0.66, 0.74, 0, m.g);
  tl.malla(tl.guardar(juntar([[cajita(1.1, 0.14, 0.7, 0.05), [0, -0.79, 0]]])), tl.mat({ color: '#3A4558', roughness: 0.5 }), 0, 0, 0, m.g);
  return armar(S, m.g, (k, s) => { m.poner(k); luz.color.set(TONO[s]); luz.emissive.set(TONO[s]); b.scale.y = s === 'bien' ? 0.16 : s === 'cuidado' ? 0.34 : 0.52; });
}
/** Balanza digital: el plato baja un poco con la carga y el número está en la página */
export function balanza(tl, { nombre = 'Masa', unidad = 'g', min = 0, max = 100, d = 1, limite, palabras, ...op } = {}) {
  const b = balanzaDigital(tl, op), y0 = b.g.position.y;
  return Object.assign(armar({ nombre, unidad, min, max, d, limite, palabras }, b.g, (k) => { b.g.position.y = y0 - 0.03 * k; }), { pieza: b });
}
/** Solo el número en la página, sin pieza en la escena */
export const lectura = (op) => armar(op, null, () => {});
/** Regla de pie con un tope que sube: para lo que se compara a ojo (tiempo, altura, cantidad) */
export function escala(tl, { nombre, unidad = '', min = 0, max = 1, d = 0, limite, palabras, texto, x = 0, y = 0, z = 0, alto = 2, padre = tl.raiz, tono = '#1E5FE0' }) {
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g);
  const rayas = Array.from({ length: 6 }, (_, i) => [[new THREE.BoxGeometry(i % 5 ? 0.16 : 0.26, 0.025, 0.02), [0.12, 0.12 + (alto * i) / 5, 0.07]], '#33405A']);
  tl.malla(tl.guardar(juntarTonos([[[cajita(0.62, alto + 0.24, 0.1, 0.04), [0, alto / 2 + 0.12, 0]], '#F6F4EE'], [[cajita(0.9, 0.12, 0.5, 0.04), [0, 0, 0]], '#3A4558'], ...rayas])), tl.mat({ vertexColors: true, roughness: 0.6 }), 0, 0, 0, g);
  const m = tl.mat({ color: tono, roughness: 0.4 }), b = tl.malla(tl.guardar(new THREE.BoxGeometry(0.2, 1, 0.06).translate(0, 0.5, 0)), m, -0.12, 0.12, 0.07, g);
  return armar({ nombre, unidad, min, max, d, limite, palabras, texto }, g, (k, s) => { b.scale.y = Math.max(0.01, alto * k); m.color.set(s === 'bien' ? tono : TONO[s]); });
}

/** La perilla: un deslizador ancho con − y + y su valor. Va siempre a la vista, sobre la barra; en el celular de pie ocupa todo el ancho y,
 *  acostado, va de arriba abajo al costado derecho. salto: cuánto mueven − y +, si no es un paso. alojar(app) la pone donde toca; con hoja, solo el celular acostado la deja a la vista y en lo demás va con las cantidades (antes de «antes»). No gira la cámara: está fuera del lienzo */
export function perilla({ etiqueta, nombre = etiqueta, min, max, paso, salto = paso, valor, texto, menos = 'Menos', mas = 'Más', alCambiar }) {
  const r = h('input', { type: 'range', min: String(min), max: String(max), step: String(paso), value: String(valor), 'aria-label': nombre, 'aria-valuetext': texto(valor) }), n = h('span', { class: 'dk-v', 'aria-hidden': 'true' }, texto(valor));
  const pintar = () => { const t = texto(+r.value); ponerTexto(n, t); r.setAttribute('aria-valuetext', t); bm.disabled = +r.value <= min; bp.disabled = +r.value >= +r.max; };
  const dar = (d) => { r.value = String(+r.value + d); for (const e of ['input', 'change']) r.dispatchEvent(new Event(e, { bubbles: true })); };
  const bm = h('button', { class: 'btn kp-b', 'aria-label': menos, title: menos, onclick: () => dar(-salto) }, '−'), bp = h('button', { class: 'btn kp-b', 'aria-label': mas, title: mas, onclick: () => dar(salto) }, '+');
  r.addEventListener('input', () => { pintar(); alCambiar(+r.value); });
  const el = h('div', { class: 'kp', role: 'group', 'aria-label': nombre }, h('span', { class: 'dk-t' }, etiqueta), bm, r, bp, n);
  pintar();
  return {
    el, valor: () => +r.value,
    poner(v) { r.value = String(v); pintar(); },
    /** otro máximo, cuando depende de las cantidades */ tope(m) { r.max = String(m); pintar(); },
    alojar(app, hoja, antes = null) {
      const lado = app.compacto() && app.raiz.clientWidth > app.raiz.clientHeight, casa = lado ? app.centro : hoja || document.getElementById('inferior');
      el.classList.toggle('kp-lado', lado); app.raiz.classList.toggle('con-perilla', !hoja || app.compacto());
      if (el.parentElement !== casa) casa.insertBefore(el, lado ? null : hoja ? antes : document.getElementById('barra'));
    },
    quitar(app) { el.remove(); app.raiz.classList.remove('con-perilla'); },
  };
}

/** Varias perillas juntas, para las cantidades: en el computador van sobre la barra y en el celular, dentro de «Medir» (piezas: [[C.el, C.casa]]).
 *  selector: [nombre, segmentado], lo que se elige antes de mover una cantidad (el recipiente, la botella) */
export function cantidades(perillas, nombre = 'Cantidades', selector = null) {
  const el = h('div', { class: 'kp-par', role: 'group', 'aria-label': nombre }, selector ? h('div', { class: 'kp-sel', role: 'group', 'aria-label': selector[0] }, selector[2] ? h('span', { class: 'dk-t' }, selector[0]) : null, selector[1]) : null, ...perillas.map((p) => p.el)), casa = h('div', { class: 'kp-casa' }, el);
  document.getElementById('barra').before(casa);
  return { el, casa, ver(si) { perillas.forEach((p) => { p.el.hidden = !si; }); }, quitar() { el.remove(); casa.remove(); } };
}
/** El número que manda, grande y fijo arriba. Solo se ve en el celular: ahí la tabla completa espera en «Medir». poner(número, detalle) */
export function grande(app, nombre) {
  const n = h('b', {}), d = h('span', {}), el = h('div', { class: 'consigna km-grande', role: 'group', 'aria-label': nombre }, n, d);
  app.centro.append(el);
  return { el, poner(a, b = '') { ponerTexto(n, a); ponerTexto(d, b); d.hidden = !b; }, quitar() { el.remove(); } };
}

/** Todos los números juntos, con lo que hay que saber para leerlos. Va arriba en el computador y en «Medir» en el celular */
export const tablero = (medidores, nota) => h('div', { class: 'km-tabla', role: 'group', 'aria-label': 'Medidores' }, ...medidores.map((m) => m.el), nota ? h('p', { class: 'km-nota' }, nota) : null);
/** Lo mismo en una frase, para la voz y la lámina */
export const leerTablero = (medidores) => [...medidores].map((m) => m.el.innerText.replace(/\s+/g, ' ').trim()).join('. ');
