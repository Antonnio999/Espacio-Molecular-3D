// «Editar datos» (Fase 9C): en algunas secciones con datos iniciales (mol, gramos, porcentaje) abre una ventana para
// escribir los valores exactos, con su unidad y su rango. Se valida, se recalcula con el motor de la sección y el cálculo
// se muestra con la notación que eligió el profesor (9A). Lo editado vive solo en esta sesión (D19): no se guarda en el
// preset ni en el equipo, y «Volver a los valores por defecto» (Clase › Preset de clase) lo deshace.
import { h, aviso, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { bloqueCalculo, ponerCalculo } from './notacion_vista.js';
import { leerCampos } from './edicion_calc.js';

const SESION = new Map(); // clave de la sección → { campo: valor } editado en esta sesión
let ESCENA = null; // la última sección que se registró: { cfg, base, modo, sub, boton }
let dlg = null;

// Se llama una vez al iniciar la app: deja listos los ganchos que usa el menú Clase
export function conectarEdicionLibre(app) {
  app.hayEdicionLibre = () => SESION.size > 0;
  app.revertirEdicionLibre = () => {
    const e = ESCENA;
    SESION.clear();
    // si la sección editada sigue a la vista, vuelve a sus valores; si no, al entrar de nuevo ya viene con los de siempre
    if (e && e.modo === app.modoId && e.sub === app.subId && e.boton && e.boton.isConnected) e.cfg.aplicar({ ...e.base });
  };
}

/* cfg = {
     clave: 'estequiometria/mol', titulo,
     campos: [{ id, etiqueta, unidad, min, max, decimales, alias? }],
     valores: () => ({ id: número }),          los valores de la sección ahora
     aplicar: (valores) => void,               los pone en la escena y la recalcula con su propio motor
     resultados: (valores) => ({ bloques: [{ expr, d, titulo }], texto }),   lo que se ve con esos valores
   }
   Devuelve el botón «Editar datos» (en un contenedor que queda en el panel). */
export function edicionLibre(app, cfg) {
  const base = cfg.valores();
  const previo = SESION.get(cfg.clave);
  if (previo) cfg.aplicar({ ...base, ...previo }); // lo editado en esta sesión vuelve al regresar a la sección
  const boton = h('button', { class: 'btn ed-datos', 'aria-haspopup': 'dialog', title: 'Escribir los valores exactos con su unidad', onclick: () => abrir(app, cfg, base, boton) }, 'Editar datos');
  ESCENA = { cfg, base, modo: app.modoId, sub: app.subId, boton };
  return h('div', { 'data-quedar': '' }, boton);
}

function abrir(app, cfg, base, origen) {
  app.antesDeVentana();
  if (!dlg) dlg = crearDialogo('datos', 'Editar datos', 'dlg-datos');
  dlg.el.setAttribute('aria-label', cfg.titulo || 'Editar datos');
  dlg.caja.querySelector('h2').textContent = cfg.titulo || 'Editar datos';
  const actuales = { ...cfg.valores() };
  const entradas = {}, errores = {};
  const campos = cfg.campos.map((c) => {
    const i = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', id: `ed-${c.id}`, 'aria-describedby': `ed-e-${c.id}` });
    i.value = String(actuales[c.id]).replace('.', ',');
    const e = h('p', { class: 'ed-error', id: `ed-e-${c.id}`, role: 'alert' });
    entradas[c.id] = i; errores[c.id] = e;
    const rango = `Entre ${String(c.min).replace('.', ',')} y ${String(c.max).replace('.', ',')}${c.unidad ? ` ${c.unidad}` : ''} · hasta ${c.decimales} decimal${c.decimales === 1 ? '' : 'es'}`;
    return h('label', { class: 'ed-campo', for: `ed-${c.id}` }, h('span', {}, `${c.etiqueta}${c.unidad ? ` (${c.unidad})` : ''}`), i, h('small', {}, rango), e);
  });
  const zona = h('div', { class: 'ed-calculo', 'aria-live': 'polite' });
  const textos = () => Object.fromEntries(cfg.campos.map((c) => [c.id, entradas[c.id].value]));
  // vista previa con la notación elegida: solo cuando todo está bien escrito
  function previa() {
    const r = leerCampos(textos(), cfg.campos);
    zona.replaceChildren();
    if (!r.ok) { zona.hidden = true; return r; }
    const res = cfg.resultados(r.valores);
    zona.hidden = false;
    for (const b of res.bloques || []) { const el = bloqueCalculo(null); ponerCalculo(el, b.expr, { d: b.d, titulo: b.titulo }); zona.append(el); }
    if (res.texto) zona.append(h('p', { class: 'ptxt' }, res.texto));
    return r;
  }
  function aceptar() {
    const r = leerCampos(textos(), cfg.campos);
    cfg.campos.forEach((c) => { errores[c.id].textContent = r.errores[c.id] || ''; entradas[c.id].setAttribute('aria-invalid', String(!!r.errores[c.id])); });
    if (!r.ok) { const primero = cfg.campos.find((c) => r.errores[c.id]); entradas[primero.id].focus(); previa(); return; } // la ventana no se cierra
    SESION.set(cfg.clave, r.valores);
    cfg.aplicar({ ...r.valores });
    cerrarDialogo();
    aviso('Datos cambiados. «Volver a los valores por defecto» (menú Clase › Preset de clase) los deja como al principio.', 'ok', 4500);
  }
  for (const c of cfg.campos) {
    entradas[c.id].addEventListener('input', () => { errores[c.id].textContent = ''; entradas[c.id].setAttribute('aria-invalid', 'false'); previa(); });
    entradas[c.id].addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); aceptar(); } });
  }
  dlg.cuerpo.replaceChildren(
    h('p', { class: 'ptxt suave' }, 'Escriba los valores con coma o punto decimal. Puede agregar la unidad. Esto vale solo mientras la app esté abierta.'),
    ...campos, zona);
  dlg.pie.replaceChildren(
    h('button', { class: 'btn primario', onclick: aceptar }, 'Aceptar'),
    h('button', { class: 'btn', onclick: () => { SESION.delete(cfg.clave); cfg.aplicar({ ...base }); cerrarDialogo(); aviso('Volvieron los datos de la sección.', 'info', 2500); } }, 'Volver a los de la sección'),
    h('button', { class: 'btn', onclick: () => cerrarDialogo() }, 'Cancelar'));
  previa();
  abrirDialogo(dlg.el, { origen, foco: entradas[cfg.campos[0].id] });
}
