// Vista de la notación matemática (Fase 9A): convierte el árbol de notacion_mat.js en <span> con clases `nm-*`
// (sin MathML: Electron 1.0.x podría tener un Chromium antiguo, D4) y lo vuelve a dibujar cuando el profesor
// cambia una opción en Ajustes. Todo se escribe con textContent: nunca innerHTML.
//
// Regla crítica (4.3.3 del plan): redibujarTodo() solo cambia los hijos de los bloques registrados. No llama a
// ninguna función de sección, no toca la escena, el reproductor, los deslizadores, los <input> ni el foco.
import { h, aviso } from './ui.js';
import * as N from './notacion_mat.js';

export { dato, cociente, producto, suma, diferencia } from './notacion_mat.js';

let OPC = N.opciones();
export const opcionesActuales = () => OPC;
// Recibe lo guardado en app.ajustes.notacion (puede venir vacío o manipulado: opciones() usa la de base)
export function ponerOpciones(parcial) { OPC = N.opciones(parcial); return OPC; }

// Un dato con un número que viene de un cálculo en coma flotante: se limpia el ruido (0,1 + 0,2) antes de leerlo.
// Con un texto ('10,0') se respeta tal cual, para que conserve los decimales con que se escribió.
export function D(valor, unidad = '') {
  const v = typeof valor === 'number' ? Number(valor.toPrecision(12)) : valor;
  return N.dato(v, unidad);
}

/* ---------- del árbol de presentación a <span> ---------- */
const span = (clase, ...hijos) => { const e = document.createElement('span'); e.className = clase; e.append(...hijos); return e; };
const sup = (clase, t) => { const e = document.createElement('sup'); e.className = clase; e.textContent = t; return e; };
const texto = (t) => document.createTextNode(t);

function hijos(lista) {
  const out = [];
  lista.forEach((x, i) => { if (i) out.push(texto(' ')); out.push(nodo(x)); });
  return out;
}
function nodo(x) {
  switch (x.k) {
    case 'n': return span('nm-n', x.s);
    case 'u': return span('nm-u', x.s);
    case 'de': return span('nm-de', x.s);
    case 'o': return span('nm-o', x.s);
    case 'fila': return span('nm-fila', ...hijos(x.c));
    case 'par': return span('nm-par', texto('('), ...hijos(x.c), texto(')'));
    case 'frac': return span('nm-frac', span('nm-num', ...hijos(x.num)), span('nm-den', ...hijos(x.den)));
    case 'pot': return span('nm-pot', ...hijos(x.base), sup('nm-exp', x.exp));
    default: return texto('');
  }
}

/* ---------- bloques registrados ---------- */
const bloques = new Set();         // { el, expr, d, titulo, unidadFinal, mensaje, t }
const registro = new WeakMap();    // el → su registro
const EDAD_MIN_PURGA = 5000;       // un bloque recién creado aún puede no estar puesto en el documento

function purgar() {
  const ahora = Date.now();
  for (const r of bloques) if (!r.el.isConnected && ahora - r.t > EDAD_MIN_PURGA) { bloques.delete(r); registro.delete(r.el); }
}

const PASO_CLASE = { neutro: 'nm-paso nm-neutro', producto: 'nm-paso', potencia: 'nm-paso', escribir: 'nm-paso', resultado: 'nm-paso nm-final' };

function dibujar(r) {
  const o = OPC;
  const hijosNuevos = [];
  if (r.titulo) hijosNuevos.push(span('nm-tit', r.titulo));
  if (!r.expr && !r.mensaje) { r.el.replaceChildren(); r.el.hidden = true; return; }
  r.el.hidden = false;
  if (r.mensaje) { hijosNuevos.push(span('nm-error', r.mensaje)); r.el.replaceChildren(...hijosNuevos); return; }
  try {
    const separada = o.unidades === 'separada';
    // separada y con unidad equivalente declarada (física): los números solos y la unidad del resultado aparte
    const eq = separada ? N.bloqueNumerico(r.expr, o, { d: r.d }) : N.ecuacion(r.expr, o, { d: r.d, unidadFinal: r.unidadFinal });
    const voz = N.aVoz(eq.arbol.c);
    const caja = span('nm-eq', nodo(eq.arbol));
    caja.setAttribute('role', 'img');
    caja.setAttribute('aria-label', voz);
    caja.title = N.aTexto(eq.arbol.c);
    hijosNuevos.push(caja);
    if (eq.aviso === 'fraccion_grande') hijosNuevos.push(span('nm-aviso', 'La fracción es muy grande; se muestra en decimal.'));
    if (separada) {
      if (r.unidadFinal != null) {
        const u = N.presentarUnidad(N.unidad(r.unidadFinal), o.division);
        hijosNuevos.push(span('nm-unidad', 'Unidad del resultado: ', ...u.map(nodo)));
      } else {
        const a = N.analisisDimensional(r.expr);
        const lista = document.createElement('ol');
        lista.className = 'nm-pasos';
        a.pasos.forEach((p) => {
          const li = document.createElement('li');
          li.className = PASO_CLASE[p.tipo] || 'nm-paso';
          li.append(span('nm-paso-t', p.texto), texto(' — '), span('nm-paso-e', p.explica));
          lista.append(li);
        });
        hijosNuevos.push(lista);
      }
    }
  } catch (e) {
    if (e instanceof N.ErrorNotacion && e.codigo === 'division_cero') hijosNuevos.push(span('nm-error', 'No se puede dividir por cero.'));
    else { hijosNuevos.push(span('nm-error', 'No se pudo escribir este cálculo.')); console.error(e); }
  }
  r.el.replaceChildren(...hijosNuevos);
}

// Crea un bloque de cálculo y lo registra. expr: (puede ser null: el bloque queda oculto hasta el primer ponerCalculo) expresión de notacion_mat (dato, cociente, producto…).
// d: decimales de la sección ("estándar"). unidadFinal: unidad equivalente para el resultado (V/Ω → 'A').
export function bloqueCalculo(expr, { d = 2, titulo = '', unidadFinal = null, clase = '' } = {}) {
  purgar();
  const el = h('div', { class: ('nm-bloque ' + clase).trim() });
  const r = { el, expr, d, titulo, unidadFinal, mensaje: null, t: Date.now() };
  bloques.add(r); registro.set(el, r);
  dibujar(r);
  return el;
}

// Cambia la expresión de un bloque que ya existe (las secciones lo usan cuando se mueve un deslizador).
export function ponerCalculo(el, expr, { d, titulo, unidadFinal } = {}) {
  const r = registro.get(el);
  if (!r) return bloqueCalculo(expr, { d, titulo, unidadFinal });
  r.expr = expr; r.mensaje = null;
  if (d !== undefined) r.d = d;
  if (titulo !== undefined) r.titulo = titulo;
  if (unidadFinal !== undefined) r.unidadFinal = unidadFinal;
  dibujar(r);
  return el;
}

// Cambia el bloque por un mensaje corto (por ejemplo, un circuito sin corriente) sin quitarle su lugar en el registro.
export function ponerAviso(el, mensaje) {
  const r = registro.get(el);
  if (!r) return el;
  r.mensaje = mensaje;
  dibujar(r);
  return el;
}

// Se llama al cambiar una opción en Ajustes. Un solo aviso para el lector de pantalla, no uno por bloque.
export function redibujarTodo({ avisar = true } = {}) {
  purgar();
  for (const r of [...bloques]) if (r.el.isConnected) dibujar(r);
  if (avisar) aviso('Notación actualizada.', 'info', 3000);
}

// Para las pruebas con navegador: cuántos bloques hay registrados y puestos en la página
export const _contarBloques = () => [...bloques].filter((r) => r.el.isConnected).length;
