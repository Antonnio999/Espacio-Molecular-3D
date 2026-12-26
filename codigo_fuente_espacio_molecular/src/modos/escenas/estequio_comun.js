// Piezas de pantalla compartidas por las escenas de “Estequiometría” (OA 20): letreros, tabla de masas,
// respuesta escrita, estaciones del camino g → mol → mol → g, flechas y deslizadores de la barra.
import * as THREE from 'three';
import { h, boton } from '../../ui.js';
import { cifra, cuadre, txFormula, txEcuacion, molDeMasa, leerNumero, diagnostico } from './estequio_calc.js';
import { ECS, resolver } from './estequio_datos.js';
import { v3 } from './taller.js';
import { balanzaDigital, cajita } from '../../piezas.js';
import { sonido } from '../../sonido.js';

/* ---------- letreros ---------- */
// cartel blanco que se agranda solo si en la pantalla quedara chico (13 px o más de letra)
export function rotulo(tl, t, x, y, { alto, z = 0.5, extra = {}, padre, prio = 0, lado } = {}) {
  const lineas = String(t).split('\n').length;
  const s = tl.cartel(t, alto ?? 0.52 + 0.44 * (lineas - 1), x, y, z, extra, padre);
  s.userData.minPx = 24 * lineas;
  if (prio) s.userData.prio = prio;
  if (lado === 'izq') s.center.set(0, 0.5); else if (lado === 'der') s.center.set(1, 0.5);
  return s;
}
// escribir un letrero cuyo número de líneas puede cambiar: cada línea mantiene su alto
export function escribir(tl, s, t, porLinea = 0.48) {
  if (s.userData.texto === t) return;
  const lineas = String(t).split('\n').length;
  const alto = 0.52 + (porLinea - 0.04) * (lineas - 1);
  s.userData.alto = alto;
  s.userData.minPx = 24 * lineas;
  tl.escribir(s, t);
}
export const COLOR_FUERTE = { color: '#FFFFFF', fondo: '#1E6BFF', borde: '#1E6BFF' };
export const COLOR_ROJO = { color: '#FFFFFF', fondo: '#C8323C', borde: '#C8323C' };

// números cortos: 2,5 mol y 3 mol (sin ceros de más), para las frases
export const corto = (x, d = 1) => cifra(x, d).replace(/,0+$/, '');

/* ---------- tabla de masas: sustancia, mol y gramos ----------
   filas: [{ lado: 'r'|'p', f, mol, g, nombre? }] */
export function tablaMasas(filas, { d = 2, rotulos = ['Total de reactantes', 'Total de productos'] } = {}) {
  const cuerpo = h('tbody');
  const nota = h('p', { class: 'ptxt suave', hidden: true });
  const el = h('div', { 'data-quedar': '' },
    h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Sustancia'), h('th', {}, 'mol'), h('th', {}, 'gramos'))), cuerpo),
    nota);
  let antes = '';
  function poner(nuevas) {
    const clave = JSON.stringify(nuevas);
    if (clave === antes) return;
    antes = clave;
    cuerpo.innerHTML = '';
    let peor = 0;
    ['r', 'p'].forEach((lado, i) => {
      const l = nuevas.filter((x) => x.lado === lado);
      const q = cuadre(l.map((x) => x.g), d);
      l.forEach((x) => cuerpo.append(h('tr', {}, h('td', {}, x.nombre || txFormula(x.f)), h('td', {}, x.mol == null ? '—' : cifra(x.mol, 3)), h('td', {}, `${cifra(x.g, d)} g`))));
      cuerpo.append(h('tr', { class: 'sel' }, h('td', {}, h('b', {}, rotulos[i])), h('td', {}, ''), h('td', {}, h('b', {}, `${q.total} g`))));
      peor = Math.max(peor, Math.abs(q.desfase));
    });
    nota.hidden = !peor;
    nota.textContent = peor ? `Si suma los números redondeados le da ${cifra(peor, d)} g de diferencia. Es por el redondeo: la masa se conserva.` : '';
  }
  if (filas) poner(filas);
  return { el, poner };
}

/* ---------- respuesta escrita ---------- */
const MENSAJE = {
  gramosConCoef: () => 'Usó los coeficientes con los gramos. Los coeficientes cuentan <b>mol</b>: primero pase los gramos a mol.',
  sinCoef: () => 'Le faltó la proporción de la ecuación: mire los coeficientes.',
  coefAlReves: (ej) => `Usó la proporción al revés. ¿Cuántos mol de ${txFormula(ej.a)} salen de ${cifra(molDeMasa(ej.g, ej.de), 3)} mol de ${txFormula(ej.de)}?`,
  quedoEnMol: () => 'Eso son los <b>mol</b>. Falta multiplicar por la masa molar para tener gramos.',
  redondeo: () => 'Está muy cerca. Puede que haya redondeado antes de terminar: guarde 3 decimales.',
  lejos: () => 'Todavía no. Siga el camino: gramos → mol → mol → gramos.',
  ilegible: () => 'Escriba un número, por ejemplo 17,5.',
  negativo: () => 'Una masa no puede ser negativa.',
};
const enunciado = (ej) => {
  const e = ECS[ej.ec];
  const deProducto = e.p.some(([f]) => f === ej.de);
  return deProducto
    ? `¿Cuántos gramos de ${txFormula(ej.a)} se necesitan para formar ${cifra(ej.g, 0)} g de ${txFormula(ej.de)}?`
    : `Con ${cifra(ej.g, 0)} g de ${txFormula(ej.de)}, ¿cuántos gramos de ${txFormula(ej.a)} se forman?`;
};
export function campoRespuesta(ejercicios) {
  let i = 0;
  const ecu = h('p', { class: 'ptxt suave' });
  const pide = h('p', { class: 'ptxt' });
  const entrada = h('input', { type: 'text', inputmode: 'decimal', class: 'buscar', autocomplete: 'off', 'aria-label': 'Su respuesta en gramos' });
  const res = h('p', { class: 'nota-estado', role: 'status', hidden: true });
  function comprobar() {
    const ej = ejercicios[i], { correcto, trampas } = resolver(ej);
    const dado = leerNumero(entrada.value);
    const que = diagnostico(dado, correcto, trampas);
    let html;
    if (que === 'bien') {
      html = `✓ Correcto: ${cifra(correcto)} g.${Math.abs(dado - correcto) > 0.005 * correcto ? ' La app usa masas con más decimales; su redondeo está bien.' : ''}`;
    } else html = MENSAJE[que](ej);
    res.hidden = false;
    res.dataset.tipo = que === 'bien' ? 'ok' : 'alerta';
    sonido.tocar(que === 'bien' ? 'acierto' : 'aviso');
    res.dataset.diag = que;
    res.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${html}</span>`;
  }
  function poner() {
    const ej = ejercicios[i];
    ecu.textContent = txEcuacion(ECS[ej.ec]);
    pide.textContent = enunciado(ej);
    entrada.value = '';
    res.hidden = true; res.dataset.diag = '';
  }
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); comprobar(); } e.stopPropagation(); });
  const el = h('div', { 'data-quedar': '', class: 'psec est-resp' }, ecu, pide,
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, entrada, h('b', {}, 'g')),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, boton('Comprobar', comprobar, 'primario'),
      ejercicios.length > 1 ? boton('Otro ejercicio', () => { i = (i + 1) % ejercicios.length; poner(); }) : null),
    res);
  poner();
  return { el, entrada, actual: () => ejercicios[i].id };
}

/* ---------- estaciones: un plato (balanza o contador) con su letrero ---------- */
// rotuloBajo: el letrero va bajo el plato (hay un objeto encima); si no, va sobre el plato
export function estacion(tl, x, y, nombre, { ancho = 2.6, bajo = false, alto = 0.96, balanza = false } = {}) {
  let plato;
  if (balanza) plato = balanzaDigital(tl, { x, y: y - 0.45, ancho: ancho * 0.88, alto: 0.4, hondo: 1.5, cuadrado: [ancho * 0.84, 0.1, 1.2] }).plato;
  else {
    plato = tl.mat({ color: '#5B667A', metalness: 0.4, roughness: 0.35 });
    tl.malla(tl.guardar(cajita(ancho, 0.16, 1.1, 0.05)), plato, x, y, 0);
    tl.malla(tl.guardar(cajita(ancho * 0.45, 0.24, 0.7, 0.06)), tl.mat({ color: '#8A93A3', metalness: 0.35, roughness: 0.45 }), x, y - 0.18, 0);
  }
  const s = rotulo(tl, `${nombre}\n—`, x, y + (bajo ? -0.82 : 0.65), { alto, prio: 2 });
  let encendida = false;
  return {
    cartel: s,
    poner(valor, rot = nombre) { tl.escribir(s, `${rot}\n${valor}`); },
    encender(v) {
      if (v === encendida) return;
      encendida = v;
      plato.color.set(v ? '#F59E0B' : '#5B667A');
      plato.emissive.set(v ? '#7A4A00' : '#000000');
    },
  };
}

// flecha entre dos puntos; con doble = true tiene punta en los dos extremos. encender(v) la pinta
// deLetrero: la flecha solo acompaña textos y se oculta con ellos (ver letreros.js)
export function flecha(tl, a, b, { doble = false, r = 0.07, deLetrero = null } = {}) {
  const m = tl.mat({ color: '#8A93A3', roughness: 0.5 });
  const A = v3(...a), B = v3(...b), d = B.clone().sub(A).normalize();
  const punta = tl.guardar(new THREE.ConeGeometry(0.2, 0.38, 20));
  const cabo = (fin, dir) => {
    const c = tl.malla(punta, m);
    c.position.copy(fin).addScaledVector(dir, -0.19);
    c.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    return c;
  };
  const piezas = [tl.varilla(A.clone().addScaledVector(d, doble ? 0.3 : 0), B.clone().addScaledVector(d, -0.3), r, m), cabo(B, d)];
  if (doble) piezas.push(cabo(A, d.clone().negate()));
  if (deLetrero) piezas.forEach((p) => { p.userData.deLetrero = deLetrero; });
  let encendida = false;
  return {
    encender(v) {
      if (v === encendida) return;
      encendida = v;
      m.color.set(v ? '#F59E0B' : '#8A93A3'); m.emissive.set(v ? '#7A4A00' : '#000000');
    },
  };
}

/* ---------- deslizador de la barra, con su valor al lado ---------- */
export function deslizador({ etiqueta, min, max, paso, valor, texto, alCambiar, alSoltar }) {
  const rango = h('input', { type: 'range', min: String(min), max: String(max), step: String(paso), value: String(valor), 'aria-label': etiqueta, style: { width: '170px', accentColor: 'var(--vivo)' } });
  const vista = h('span', { class: 'dk-v' }, texto(valor));
  rango.addEventListener('input', () => { const v = +rango.value; vista.textContent = texto(v); alCambiar(v); });
  if (alSoltar) rango.addEventListener('change', () => alSoltar(+rango.value));
  const el = h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, etiqueta), rango, vista);
  // deja el deslizador y su número en un valor (puede tener más decimales que el paso)
  el.poner = (v) => { rango.value = String(v); vista.textContent = texto(v); };
  return el;
}
