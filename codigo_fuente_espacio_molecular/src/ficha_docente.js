// «Para docentes» (1.6.0, tecla O): una ficha de una plana de la sección abierta. OA oficial, lo que conviene saber antes, lo que suelen creer (con
// su fuente), tres preguntas, la clase en 5E con minutos, los tres niveles y cómo apoyar o desafiar. Los datos están en fichas_docente/ y las
// cuentas en ficha_calc.js. Trae respuestas: en Modo docente o interrogando pide confirmar, y hasta entonces nada de la ficha está en la página.
import { h, aviso, boton, segmentado, crearDialogo, abrirDialogo, cerrarDialogo, copiarTexto, escribiendo, notaEstado, COMPACTO } from './ui.js';
import { leer, escribir, borrar } from './almacen.js';
import { rotuloOA } from './curriculo.js';
import { MOMENTOS } from './momentos_datos.js';
import { resolverPregunta } from './momentos_calc.js';
import { BANCO } from './ticket_datos.js';
import { AVISOS } from './avisos_modelo_datos.js';
import { acceso } from './accesibilidad.js';
import { imprimirHoja } from './imprimir.js';
import { LIMITES } from './preset_calc.js';
import { claveFicha } from './secuencia_calc.js';
import { DURACIONES, ETAPAS, TIPOS, NIVELES, AVISO_IDEAS, AVISO_5E, AVISO_FICHA, MARCO, seccionDe, cursoDe, indiceFichas, armarFicha, minutos, cita, textoFicha } from './ficha_calc.js';

const NOTAS = 'notas-docente'; // { 'modo-sub': lo que escribió el docente }
const COLUMNAS = ['Suelen pensar', 'Por qué parece razonable', 'Cómo mostrarlo aquí', 'Pregunta que lo detecta'];

export function iniciarFichaDocente(app) {
  let d, nota, x = null, dur = 45, quedo = null, contado = false, espera = 0, bPie = [], permiso = false; // permiso: en esta apertura ya se aceptó mostrarla
  let notas = leer(NOTAS, {}); if (!notas || typeof notas !== 'object') notas = {};
  const nombreDe = (k) => app.nombreSeccion(...seccionDe(k));
  const abierta = () => !!d && !d.el.hidden;
  const decir = (t, tipo = 'ok') => { nota.textContent = t; nota.dataset.tipo = tipo; nota.hidden = !t; };

  /* ---------- de la ficha a la escena ---------- */
  function salir() {
    cerrarDialogo();
    if (contado || app.ajustes.docente) return;
    contado = true;
    const k = { si: 'la tecla O o ', alt: 'Alt + O o ' }[acceso().teclas] || '';
    aviso(`Para volver a la ficha: ${k}Más → Clase → Para docentes.`, 'info', 5000);
  }
  function ver(j) { // j: número del momento, desde 1
    const m = MOMENTOS[x.clave];
    salir();
    if (app.ajustes.docente) app.momentos.ir(j - 1); else app.momentos.llegar(m.m[j - 1].haz);
  }
  const irSeccion = (k) => { salir(); app.irModo(...seccionDe(k)); };
  // «Dar esta clase»: a la pantalla de sala con los cinco pasos de la ficha, cada uno en su momento y con sus minutos (secuencia.js). La clase
  // guardada del docente no se toca. Una sección sin ficha completa no tiene pasos: se proyecta con su OA, como siempre
  function dar() {
    const { f, clave } = x, oa = x.oa.id;
    cerrarDialogo();
    if (f) { app.secuencia.dar(claveFicha(clave, dur)); return; }
    if (!app.ajustes.docente) app.ponerDocente(true);
    if (app.clase.actual().id !== 'preset') app.clase.elegir(oa);
  }
  const HERRAMIENTAS = {
    interrogar: ['Interrogar', 'I', (m) => { if (m) ver(m); else salir(); if (!app.interrogar.activo) app.interrogar.alternar(); }],
    compartir: ['Código QR', 'Q', () => { salir(); app.compartir.abrir(); }],
    ticket: ['Ticket de salida', 'T', () => app.abrirTicket()],
  };

  /* ---------- piezas ---------- */
  const mini = (t, f, extra = {}) => h('button', { class: 'btn mini', onclick: f, ...extra }, t);
  const bVer = (j) => (j ? mini(`Ver «${x.momentos[j - 1]}»`, () => ver(j), { class: 'btn mini fd-ver' }) : null);
  const bHerr = (k, m) => (k ? h('button', { class: 'btn mini fd-herr', 'data-h': k, onclick: () => HERRAMIENTAS[k][2](m) }, HERRAMIENTAS[k][0]) : null);
  const resp = (r) => h('details', { class: 'fd-resp' }, h('summary', {}, 'Respuesta'), h('p', { class: 'ptxt' }, r));
  const p = (t, c = '') => h('p', { class: `ptxt ${c}` }, t);
  const defs = (l) => h('dl', { class: 'fd-dl' }, ...l.map(([t, ...v]) => h('div', {}, h('dt', {}, t), h('dd', {}, ...v))));
  // una parte: en el celular es un acordeón; en el computador están todas abiertas
  const parte = (id, t, ancha, ...cont) => h('details', { class: `fd-parte${ancha ? ' fd-ancha' : ''}`, 'data-parte': id, open: '' }, h('summary', {}, h('h3', {}, t)), h('div', { class: 'fd-cont' }, ...cont));

  const parteOA = () => {
    const { oa, oficial, otros, hab } = x;
    if (!oa) return parte('oa', 'Qué se trabaja', false, p('Es una actividad de práctica: no tiene un OA propio.'));
    return parte('oa', 'Qué se trabaja', false,
      p(`${rotuloOA(oa)} · ${cursoDe(oa)} · ${oa.eje}`, 'fd-oa'),
      h('blockquote', { class: 'fd-cita' }, p(oficial ? oficial.texto : oa.texto), oficial && oficial.puntos.length ? h('ul', { class: 'plista' }, ...oficial.puntos.map((t) => h('li', {}, t))) : null),
      hab ? h('p', { class: 'ptxt' }, h('b', {}, 'Habilidad: '), hab) : null,
      otros.length ? p(`También se relaciona con: ${otros.map((o) => `${rotuloOA(o)} (${o.corto.toLowerCase()})`).join(', ')}.`, 'suave') : null);
  };
  const parteAntes = () => parte('antes', 'Antes de esto conviene saber', false,
    h('ul', { class: 'plista fd-antes' }, ...x.f.antes.map(([t, k]) => h('li', {}, t, ' ', mini(`Repasar en «${nombreDe(k)}»`, () => irSeccion(k), { class: 'btn mini fd-ir' })))));
  function parteCreen() {
    const cel = (i, ...c) => h('td', { role: 'cell', 'data-t': COLUMNAS[i] }, ...c);
    const filas = x.f.creen.map((c) => h('tr', { role: 'row' },
      cel(0, h('b', {}, `«${c.dice}»`), h('small', { class: 'fd-fuente' }, `Fuente: ${cita(c.f)}`)), cel(1, c.porque), cel(2, c.muestra, bVer(c.m)), cel(3, c.q, resp(c.r))));
    return parte('creen', 'Lo que suelen creer', true,
      h('table', { class: 'tablita fd-tabla', role: 'table', 'aria-label': 'Lo que suelen creer' }, h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ...COLUMNAS.map((t) => h('th', { scope: 'col', role: 'columnheader' }, t)))), h('tbody', { role: 'rowgroup' }, ...filas)),
      p(AVISO_IDEAS, 'suave'), miCurso());
  }
  // «Lo vi en mi curso»: queda en este equipo; en el archivo de la clase solo va si se pide (presets.js)
  function miCurso() {
    const k = x.clave, est = h('span', { role: 'status', class: 'fd-guardado' }), traida = (app.presetNotas() || {})[k];
    const t = h('textarea', { rows: '2', maxlength: String(LIMITES.nota), id: 'fdNota', placeholder: 'Por ejemplo: creen que…' });
    t.value = notas[k] || '';
    const guardar = () => {
      clearTimeout(espera); espera = 0;
      const v = t.value.trim(); if (v === (notas[k] || '')) return;
      if (v) notas[k] = v; else delete notas[k];
      const ok = Object.keys(notas).length ? escribir(NOTAS, notas) : (borrar(NOTAS), true);
      est.textContent = ok ? (v ? 'Guardado en este equipo.' : 'Nota borrada.') : 'Este equipo no permite guardar la nota.';
    };
    t.addEventListener('input', () => { est.textContent = ''; clearTimeout(espera); espera = setTimeout(guardar, 500); });
    t.addEventListener('change', guardar);
    return h('div', { class: 'fd-mio' }, h('label', { for: 'fdNota' }, 'Lo vi en mi curso'), t, est,
      traida && traida !== notas[k] ? h('div', { class: 'fd-traida' }, p(`En la clase guardada: ${traida}`), mini('Copiar a mis notas', (e) => { t.value = [t.value.trim(), traida].filter(Boolean).join('\n').slice(0, LIMITES.nota); guardar(); e.currentTarget.closest('.fd-traida').remove(); t.focus(); })) : null,
      p('Queda solo en este equipo. Para llevarla a otro, márquela en Clase guardada → Editar.', 'suave'));
  }
  const partePreguntas = () => parte('preg', 'Tres preguntas para la clase', false,
    h('ol', { class: 'fd-lista' }, ...x.f.preg.map(([q, r], i) => h('li', {}, h('b', {}, TIPOS[i]), p(q), resp(r)))));
  function parte5E() {
    const lista = h('ol', { class: 'fd-lista fd-5e' });
    const pintar = () => lista.replaceChildren(...x.f.c5.map(([t, m, k], i) => h('li', {}, h('b', {}, ETAPAS[i], h('span', { class: 'fd-min' }, `${minutos(x.f, dur)[i]} min`)), p(t), i === 3 && dur === 90 ? p(`Además: ${x.f.mas}`, 'fd-mas') : null,
      m || k ? h('div', { class: 'fd-botones' }, bVer(m), bHerr(k, m)) : null)));
    const sel = segmentado(DURACIONES.map((n) => [n, `${n} minutos`]), dur, (v) => { dur = +v; pintar(); }, 'fd-dur'); sel.setAttribute('aria-label', 'Duración de la clase');
    pintar();
    return parte('5e', 'La clase paso a paso (5E)', false, sel, lista, p(AVISO_5E, 'suave'),
      h('div', { class: 'fd-dar' }, boton('Dar esta clase', dar, 'primario'), boton('Cambiarla antes', () => { const ficha = { clave: x.clave, dur }; cerrarDialogo(); app.secuencia.abrir(null, { ficha }); }, 'fd-cambiar'), p('Abre la pantalla de sala con estos cinco pasos y un reloj que no suena. Av Pág pasa al siguiente.', 'suave')));
  }
  const parteNiveles = () => parte('niveles', 'Los tres niveles', false, defs(x.f.niveles.map((t, i) => [NIVELES[i], t])));
  const parteApoyo = () => parte('apoyo', 'Más apoyo o más desafío', false, defs([['Más apoyo', x.f.apoyo], ['Más desafío', x.f.desafio]]),
    h('div', { class: 'fd-botones' }, mini('Crear una lámina de esta escena', () => { salir(); app.lamina.abrir(); })));
  // tabla de especificaciones: qué indicador del Programa mide cada reto y cómo se responde
  const COL_T = ['Nivel', 'Qué se demuestra', 'Indicador (Mineduc, 2016b)', 'Cómo se responde'], filasT = () => x.tabla.map((r) => [`${r.nivel} · ${r.nombre}`, r.demuestra, `${r.indicador} (pág. ${r.pagina})`, `${r.maneras}. ${r.variantes} variantes`]);
  const parteRetos = () => (x.tabla.length ? parte('retos', 'Qué mide cada reto', true,
    h('table', { class: 'tablita fd-tabla fd-retos', role: 'table', 'aria-label': 'Qué mide cada reto' }, h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ...COL_T.map((t) => h('th', { scope: 'col', role: 'columnheader' }, t)))), h('tbody', { role: 'rowgroup' }, ...filasT().map((f) => h('tr', { role: 'row' }, ...f.map((t, i) => h('td', { role: 'cell', 'data-t': COL_T[i] }, t)))))),
    p('Los retos no llevan puntaje ni reloj, y la app no guarda las respuestas.', 'suave')) : null);
  const parteFuentes = () => parte('fuentes', 'Fuentes', true, h('ul', { class: 'plista fd-refs' }, ...[...x.fuentes, ...MARCO].map((t) => h('li', {}, t))), p(AVISO_FICHA, 'suave'));

  // sin ficha completa: solo lo que la app ya tiene de la sección. No se inventa nada
  function breve() {
    const m = MOMENTOS[x.clave], avisos = AVISOS[x.clave.replace('-', '/')] || [], c = app.carrusel;
    const q = m ? resolverPregunta(m.p, { ticket: BANCO, cierre: app.cierresAqui || [], ejemplo: c && c.valor ? c.valor() : null }) : null;
    return [parteOA(),
      m ? parte('momentos', 'Momentos para mostrar', false, h('div', { class: 'fd-botones' }, ...x.momentos.map((_, i) => bVer(i + 1))), x.oa ? h('div', { class: 'fd-dar' }, boton('Dar esta clase', dar, 'primario')) : null) : null,
      q && q.r ? parte('preg', 'Una pregunta para la clase', false, h('div', {}, p(q.q), resp(q.r))) : null,
      avisos.length ? parte('limites', 'Qué simplifica el modelo', false, h('ul', { class: 'plista' }, ...avisos.map((t) => h('li', {}, t)))) : null,
      parte('mio', 'Mis notas', true, miCurso())];
  }
  // desde la portada, o para ir a otra: todas las fichas, por OA
  const indice = () => indiceFichas().map(([o, l]) => h('section', { class: 'fd-indice' }, h('h3', {}, `${rotuloOA(o)} · ${o.corto}`), h('div', { class: 'fd-botones' }, ...l.map((k) => boton(nombreDe(k), () => abrirEn(k), 'fd-ir')))));
  function elegir() {
    const s = h('select', { id: 'fdCual', 'aria-label': 'Ver la ficha de otra sección', onchange: () => abrirEn(s.value) },
      x.f ? null : h('option', { value: '', disabled: '', selected: '' }, 'Otra sección con ficha completa…'),
      ...indiceFichas().map(([o, l]) => h('optgroup', { label: `${cursoDe(o)} · ${rotuloOA(o)} · ${o.corto}` }, ...l.map((k) => h('option', { value: k, selected: k === x.clave ? '' : null }, nombreDe(k))))));
    return s;
  }
  const abrirEn = (k) => { quedo = null; app.irModo(...seccionDe(k)); }; // la ventana sigue abierta: la ficha cambia con la sección (alEntrar)

  /* ---------- pintar ---------- */
  function pintar({ foco = false } = {}) {
    guardarPendiente();
    const casa = app.modoId === 'inicio';
    x = casa ? null : armarFicha(app.modoId, app.subId);
    d.el.classList.remove('fd-tapada'); d.pie.hidden = false; decir('');
    for (const b of bPie) b.hidden = casa;
    if (casa) { d.cuerpo.replaceChildren(p('Cada ficha trae el OA, los errores más frecuentes, tres preguntas y la clase en 5E. Elija una sección:'), ...indice()); d.cuerpo.scrollTop = 0; return; }
    const partes = x.f ? [parteOA(), parteAntes(), parteCreen(), partePreguntas(), parte5E(), parteNiveles(), parteApoyo(), parteRetos(), parteFuentes()] : breve();
    const zona = h('div', { class: 'fd-partes' }, ...partes.filter(Boolean));
    if (COMPACTO.matches) [...zona.children].forEach((e, i) => { e.open = i === 0; });
    d.cuerpo.replaceChildren(h('div', { class: 'fd-cab' }, h('p', { class: 'fd-seccion' }, app.nombreSeccion(app.modoId, app.subId)), elegir()),
      x.f ? '' : p('Esta sección todavía no tiene una ficha completa. Aquí está lo que la app ya sabe de ella.', 'fd-breve'), zona);
    d.cuerpo.scrollTop = 0;
    if (foco) { const s = d.cuerpo.querySelector('#fdCual'); if (s) s.focus({ preventScroll: true }); }
  }
  function guardarPendiente() { const t = espera && d.cuerpo.querySelector('#fdNota'); if (t) t.dispatchEvent(new Event('change')); }
  // proyectando, la ficha mostraría las respuestas al curso: primero se pregunta, sin nada de ella en la página
  function preguntar(seguir) {
    d.el.classList.add('fd-tapada'); d.pie.hidden = true;
    const no = boton('Volver a la escena', () => cerrarDialogo(), 'primario');
    d.cuerpo.replaceChildren(h('div', { class: 'fd-tapa' }, h('p', { class: 'ptxt' }, h('b', {}, 'Esta ficha trae respuestas.')),
      p(app.interrogar.activo ? 'Está interrogando: la ficha muestra los nombres que ahora están tapados. Si proyecta la pantalla, el curso los verá.' : 'Está en Modo docente. Si proyecta la pantalla, el curso las verá.'),
      h('div', { class: 'fd-botones' }, no, boton('Mostrar la ficha', seguir))));
    return no;
  }

  /* ---------- copiar e imprimir ---------- */
  const datos = () => ({ nombre: app.nombreSeccion(app.modoId, app.subId), nombreDe, dur, nota: notas[x.clave] || '' });
  async function copiar() {
    guardarPendiente();
    const ok = await copiarTexto(textoFicha(x, datos()));
    decir(ok ? 'Ficha copiada: ya se puede pegar en su planificación.' : 'No se pudo copiar. Puede imprimirla.', ok ? 'ok' : 'alerta');
  }
  function hoja() { // una plana: dos columnas, las respuestas a la vista y espacio para anotar
    const { f, oa, oficial, hab } = x, n = datos(), b = (t, c) => h('section', c ? { class: c } : {}, ...t);
    const cab = h('header', {}, h('h1', {}, n.nombre), h('p', {}, ['Para docentes', oa && `${rotuloOA(oa)} · ${cursoDe(oa)}`, f && `${dur} minutos`].filter(Boolean).join(' · ')));
    const ofi = oa ? b([h('h2', {}, 'Qué se trabaja'), h('p', {}, oficial ? oficial.texto : oa.texto, oficial && oficial.puntos.length ? ` ${oficial.puntos.join(' ')}` : ''), hab ? h('p', {}, h('b', {}, 'Habilidad: '), hab) : null]) : null;
    const lineas = (v) => h('div', { class: 'hf-notas' }, h('h2', {}, 'Notas'), v ? h('p', {}, v) : null);
    const pie = h('footer', {}, f ? `Fuentes: ${x.fuentes.join(' ')} ` : '', `${AVISO_FICHA} Espacio Molecular 3D.`);
    if (!f) return [cab, ofi, b([h('h2', {}, 'Momentos para mostrar'), h('p', {}, x.momentos.join(' · ') || '—')]), lineas(n.nota), pie];
    const dl = (l) => h('dl', {}, ...l.flatMap(([t, v]) => [h('dt', {}, t), h('dd', {}, v)]));
    return [cab, h('div', { class: 'hf-dos' }, ofi, b([h('h2', {}, 'Antes conviene saber'), h('ul', {}, ...f.antes.map(([t, k]) => h('li', {}, `${t} (${nombreDe(k)})`))), h('h2', {}, 'Los tres niveles'), dl(f.niveles.map((t, i) => [NIVELES[i], t]))])),
      b([h('h2', {}, 'Lo que suelen creer'), h('table', {}, h('thead', {}, h('tr', {}, ...COLUMNAS.map((t) => h('th', {}, t)))), h('tbody', {}, ...f.creen.map((c) => h('tr', {}, h('td', {}, h('b', {}, c.dice), ` (${cita(c.f)})`), h('td', {}, c.porque), h('td', {}, c.m ? h('i', {}, `${x.momentos[c.m - 1]}. `) : null, c.muestra), h('td', {}, c.q, ' ', h('i', {}, c.r))))))]),
      h('div', { class: 'hf-dos' }, b([h('h2', {}, `La clase en 5E, ${dur} minutos`), h('ol', {}, ...f.c5.map(([t, m], i) => h('li', {}, h('b', {}, `${ETAPAS[i]} (${minutos(f, dur)[i]} min). `), t, m ? h('i', {}, ` [${x.momentos[m - 1]}]`) : null, i === 3 && dur === 90 ? ` Además: ${f.mas}` : null)))]),
        b([h('h2', {}, 'Tres preguntas'), h('ol', {}, ...f.preg.map(([q, r], i) => h('li', {}, h('b', {}, `${TIPOS[i]}. `), q, ' ', h('i', {}, r)))), h('h2', {}, 'Más apoyo o más desafío'), dl([['Apoyo', f.apoyo], ['Desafío', f.desafio]])])),
      lineas(n.nota), pie];
  }
  function reverso() { // la tabla de los retos, en la otra cara: la ficha sigue siendo una plana
    return h('article', { class: 'hf hf-reverso' }, h('header', {}, h('h1', {}, 'Qué mide cada reto'), h('p', {}, datos().nombre)),
      h('section', {}, h('table', {}, h('thead', {}, h('tr', {}, ...COL_T.map((t) => h('th', {}, t)))), h('tbody', {}, ...filasT().map((f) => h('tr', {}, ...f.map((t) => h('td', {}, t))))))),
      h('div', { class: 'hf-notas' }, h('h2', {}, 'Cómo le fue al curso')), h('footer', {}, 'Los retos no ponen nota ni guardan nombres. Espacio Molecular 3D.'));
  }
  function imprimir() {
    guardarPendiente();
    imprimirHoja(h('div', {}, h('article', { class: 'hf' }, ...hoja().filter(Boolean)), x.tabla.length ? reverso() : null), { clase: 'hoja-ficha', alFallar: () => decir('Aquí no se puede imprimir. Copie el texto y péguelo en un documento.', 'alerta') });
  }

  /* ---------- abrir ---------- */
  function armar() {
    d = crearDialogo('fichaDocente', 'Para docentes', 'dlg-fd');
    nota = notaEstado('fd-nota');
    d.cuerpo.tabIndex = 0; d.cuerpo.setAttribute('role', 'region'); d.cuerpo.setAttribute('aria-label', 'Ficha de la sección'); // se baja con las flechas
    bPie = [boton('Copiar texto', copiar), boton('Imprimir', imprimir)];
    d.pie.append(nota, ...bPie, boton('Cerrar', () => cerrarDialogo()));
  }
  const teclas = (e) => { if (e.key.toLowerCase() !== 'o' || e.ctrlKey || e.metaKey || e.altKey || escribiendo(e)) return false; cerrarDialogo(); return true; };
  function alCerrar() { // no queda nada escondido en la página; al volver a la misma ficha, se sigue donde se iba
    guardarPendiente();
    if (x && !d.el.classList.contains('fd-tapada')) quedo = { clave: x.clave, y: d.cuerpo.scrollTop, abiertas: [...d.cuerpo.querySelectorAll('.fd-parte[open]')].map((e) => e.dataset.parte) };
    d.cuerpo.replaceChildren();
    app.despertar();
  }
  const seProyecta = () => app.modoId !== 'inicio' && (app.ajustes.docente || app.interrogar.activo);
  function mostrar() {
    permiso = app.modoId !== 'inicio';
    pintar();
    if (quedo && x && quedo.clave === x.clave) { d.cuerpo.querySelectorAll('.fd-parte').forEach((e) => { e.open = quedo.abiertas.includes(e.dataset.parte); }); d.cuerpo.scrollTop = quedo.y; }
    d.cuerpo.focus({ preventScroll: true });
  }
  function abrir(origen) {
    if (!d) armar();
    app.antesDeVentana(); app.voz.detener();
    permiso = false;
    const tapa = seProyecta() ? preguntar(mostrar) : null;
    if (!tapa) d.cuerpo.replaceChildren();
    abrirDialogo(d.el, { origen: origen || document.activeElement, foco: tapa || d.cuerpo, teclas, alCerrar });
    if (!tapa) mostrar();
  }
  // la sección cambió con la ficha abierta. Desde la portada, proyectando, también se pregunta antes
  app.alEntrar.push(() => {
    if (!abierta() || d.el.classList.contains('fd-tapada')) return;
    if (seProyecta() && !permiso) preguntar(mostrar).focus(); else { permiso = app.modoId !== 'inicio'; pintar({ foco: true }); }
  });
  app.paraDocentes = { abrir, notas: () => ({ ...notas }), clave: () => (abierta() && x ? x.clave : null) };
}
