// «Secuencia de clase» (1.6.0): la clase como una lista de pasos con minutos. Se arma mirando la escena («Agregar lo que se ve ahora»), con una
// plantilla o con la clase 5E de una ficha, y se da en el Modo docente. Aquí están el armador, el reloj de la sala, la ventana para el docente y la hoja.
// No es otro sistema: los pasos viven en la «Clase guardada» (presets.js) y la recorre docente.js. Las cuentas, sin página, en secuencia_calc.js.
import { h, aviso, boton, segmentado, interruptor, crearDialogo, abrirDialogo, cerrarDialogo, cerrarVentanitas, ventanita, notaEstado, IC } from './ui.js';
import { leer, escribir } from './almacen.js';
import { MODOS } from './modos/index.js';
import { MOMENTOS } from './momentos_datos.js';
import { claveSeccion, resolverPregunta } from './momentos_calc.js';
import { BANCO } from './ticket_datos.js';
import { DURACIONES, seccionDe, indiceFichas, cursoDe } from './ficha_calc.js';
import { rotuloOA } from './curriculo.js';
import { LIMITES } from './preset_calc.js';
import { imprimirHoja } from './imprimir.js';
import { imagenDeVista, EN_EXE } from './extras.js';
import { enBase, guardarImagen, leerImagen, borrarImagen } from './cuaderno.js';
import * as S from './secuencia_calc.js';

const LIBRO = 'secuencia'; // { v, activa, m: { clave: { i, gasto } } }: en qué paso quedó cada clase y cuánto llevaba
const RELOJ = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/></svg>', PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
const SECCIONES = MODOS.filter((m) => m.id !== 'inicio').map((m) => [m, (m.subs || [{ id: null, nombre: m.nombre }]).filter((s) => !s.en)]);

export function iniciarSecuencia(app) {
  const $ = (id) => document.getElementById(id), nombreSec = (s) => app.nombreSeccion(s[0], s[1]);
  let libro = S.leerLibro(leer(LIBRO, null)), clave = null, r = null; // clave: 'mia' o 'ficha:…'; r: su reloj
  let tic = 0, guardado = 0, vent = null;

  /* =====================================================================================================
     Dar la clase: el reloj
     ===================================================================================================== */
  const pasos = () => { const c = app.clase.actual(); return c.paradas && r ? c.paradas : null; };
  const dando = () => !!r && !!app.ajustes.docente && !!pasos();
  const anotar = (activa = dando()) => { if (!r) return; S.mirar(r, Date.now()); libro = S.anotar(libro, clave, r, activa); escribir(LIBRO, libro); guardado = Date.now(); };
  const deFicha = (k) => { const f = S.leerClaveFicha(k); return f && { corto: `${nombreSec(seccionDe(f.clave))}, ${f.dur} min`, paradas: S.deFicha(f.clave, f.dur) }; };
  const deClave = (k) => { if (k !== 'mia') return deFicha(k); const a = app.rutaAula(); return a && a.paradas ? a : null; };

  function latir() {
    clearInterval(tic); tic = 0;
    if (dando() && r.anda) tic = setInterval(() => { if (!dando()) { latir(); return; } S.mirar(r, Date.now()); if (Date.now() - guardado > 15000) anotar(); pintar(); }, 1000);
  }
  function correr(si) { if (!r) return; S.andar(r, si, Date.now()); anotar(); latir(); pintar(); }
  /** Da la secuencia desde el principio, o desde donde quedó */
  function dar(k, { seguir = false } = {}) {
    if (k === 'mia') app.claseMia.activar();
    const sec = deClave(k); if (!sec) return false;
    const g = seguir && libro.m[k];
    clave = k; r = S.relojNuevo(sec.paradas.length);
    if (g) { r.gasto = g.gasto.slice(); r.i = g.i; S.ajustar(r, sec.paradas.length); }
    S.andar(r, true, Date.now());
    app.clase.dar(k === 'mia' ? null : sec, r.i);
    anotar(true); latir(); pintar();
    return true;
  }
  // la clase que quedó a medias, para ofrecerla en «Elegir la clase»
  function porSeguir() {
    const k = Object.keys(libro.m).pop(), g = k && libro.m[k], sec = g && deClave(k);
    if (!sec || (dando() && clave === k) || !(g.i || g.gasto.some((x) => x >= 60))) return null;
    const i = Math.min(g.i, sec.paradas.length - 1);
    return { corto: sec.corto, detalle: `Quedó en el paso ${i + 1} de ${sec.paradas.length}, ${app.clase.titulo(sec.paradas[i])}`, ir: () => dar(k, { seguir: true }) };
  }
  // Modo docente encendido o apagado: al salir el reloj se detiene y se recuerda dónde iba
  function alModo(si) {
    if (!r) return;
    if (!si) { S.andar(r, false, Date.now()); anotar(false); cerrarVentana(); }
    latir(); pintar();
  }
  function enPaso(i) { // lo llama docente.js al llegar a un paso
    const p = app.clase.actual();
    if (!r || r.gasto.length !== p.paradas.length || (p.id === 'preset') !== (clave === 'mia')) { clave = p.id === 'preset' ? 'mia' : clave; r = r ? S.ajustar(r, p.paradas.length) : S.andar(S.relojNuevo(p.paradas.length), true, Date.now()); }
    S.irAPaso(r, i, Date.now()); anotar(true); latir();
  }

  /* ---------- lo que se ve en la sala: una línea fina y «3 de 14 min», junto al título ---------- */
  const texto = h('span', { class: 'doc-t' }), icono = h('span', { class: 'doc-i' }), linea = h('span', { class: 'sec-linea', 'aria-hidden': 'true' }, h('span', {}));
  const bReloj = h('button', { id: 'secReloj', class: 'doc-b', hidden: true }, icono, texto);
  const caja = h('div', { id: 'secCaja', class: 'ventanita doc-baja', role: 'group', 'aria-label': 'El paso y su tiempo', hidden: true });
  $('docSigue').before(bReloj, caja); $('docTitulo').append(linea);
  let verNota = false, dice = null, bPausa = null, iCaja = -1; // iCaja: de qué paso es el menú que está armado
  bReloj.addEventListener('click', () => { if (caja.hidden) { verNota = false; armarCaja(); } }); ventanita(bReloj, caja);
  const HERR = { ticket: ['Abrir el ticket de salida', () => app.abrirTicket(bReloj)], compartir: ['Mostrar el código QR', () => app.compartir.abrir({ sala: true })] };
  const cuenta = (p) => `Lleva ${S.llevaPaso(r)} de ${p[r.i].min} min. La clase va en ${S.llevaTodo(r)} de ${S.totalMin(p)} min.`;
  const op = (t, f, { detalle = '', cierra = true, id = null } = {}) => h('button', { class: 'cl-op', id, onclick: () => { if (cierra) cerrarVentanitas(); f(); } }, h('span', {}, h('b', {}, t), detalle ? h('small', {}, detalle) : null));
  function armarCaja() {
    const l = pasos(); if (!l) return;
    iCaja = r.i;
    const p = l[r.i], ant = l[r.i - 1], sig = l[r.i + 1], conReloj = app.ajustes.relojClase !== false;
    dice = h('span', {}); bPausa = op('', () => correr(!r.anda), { cierra: false, id: 'secPausa' });
    caja.replaceChildren(h('div', { class: 'doc-cab' }, h('b', {}, `Paso ${r.i + 1} de ${l.length} · ${app.clase.titulo(p)}`), dice), bPausa,
      ...[sig && op(`Paso siguiente: ${app.clase.titulo(sig)}`, () => app.pasoRuta(1), { detalle: `${sig.min} min`, id: 'secSig' }), ant && op(`Paso anterior: ${app.clase.titulo(ant)}`, () => app.pasoRuta(-1), { id: 'secAnt' }),
        p.h && op(...HERR[p.h]),
        p.nota && op(verNota ? 'Esconder mi nota' : 'Ver mi nota de este paso', () => { verNota = !verNota; armarCaja(); $('secNotaB').focus({ preventScroll: true }); }, { detalle: verNota ? '' : 'Si proyecta la pantalla, el curso también la verá', cierra: false, id: 'secNotaB' }),
        p.nota && verNota && h('p', { class: 'sec-nota' }, p.nota),
        puedeVentana() && op('Ventana para el docente', abrirVentana, { detalle: 'Su nota y los minutos, en otra pantalla' })].filter(Boolean),
      interruptor('Mostrar los minutos en la sala', conReloj, (v) => { app.ajustes.relojClase = v; escribir('ajustes', app.ajustes); pintar(); }));
    pintar();
  }
  const pon = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  let icoPuesto = '';
  function pintar() {
    const l = dando() ? pasos() : null, si = !!l && app.modoId !== 'inicio';
    bReloj.hidden = !si; linea.hidden = !si || app.ajustes.relojClase === false;
    if (!l) { if (!caja.hidden) cerrarVentanitas(); return; }
    if (r.gasto.length !== l.length) S.ajustar(r, l.length);
    const p = l[r.i], ver = app.ajustes.relojClase !== false, ico = ver && !r.anda ? PAUSA : RELOJ;
    if (icoPuesto !== ico) icono.innerHTML = icoPuesto = ico;
    pon(texto, ver ? `${S.llevaPaso(r)}${app.compacto() ? '/' : ' de '}${p.min} min` : '');
    bReloj.classList.toggle('doc-ico', !ver);
    const rot = `${r.anda ? 'Tiempo del paso' : 'Reloj en pausa'}: ${S.llevaPaso(r)} de ${p.min} minutos. Pausar, cambiar de paso o ver la nota`; if (bReloj.title !== rot) { bReloj.title = rot; bReloj.setAttribute('aria-label', rot); }
    linea.firstChild.style.width = `${(S.parte(r, p.min) * 100).toFixed(1)}%`;
    if (bPausa) { pon(dice, cuenta(l)); pon(bPausa.querySelector('b'), r.anda ? 'Pausar el reloj' : 'Seguir con el reloj'); }
    if (!caja.hidden && iCaja !== r.i) { verNota = false; armarCaja(); return; } // el paso cambió con el menú abierto
    pintarVentana(l);
  }

  /* ---------- otra pantalla, solo para el docente: su nota, lo que viene y los minutos ---------- */
  // En la app de Windows no: abrir otra ventana pediría más permisos. Se escribe directo en ella, sin internet ni mensajes
  const puedeVentana = () => !EN_EXE && !window.escritorio && !app.compacto();
  const viva = () => { if (vent && vent.w.closed) vent = null; return vent; };
  function cerrarVentana() { if (viva()) vent.w.close(); vent = null; }
  function abrirVentana() {
    if (viva()) { vent.w.focus(); return; }
    const w = window.open('', 'em3dDocente', 'popup,width=460,height=720');
    if (!w) { aviso('El navegador no dejó abrir la otra ventana. Permita las ventanas emergentes de esta página y pruebe de nuevo.', 'alerta', 6000); return; }
    const d = w.document, c = getComputedStyle(document.documentElement), v = (n) => c.getPropertyValue(n).trim();
    d.title = 'Para el docente · Espacio Molecular 3D'; d.documentElement.lang = 'es';
    const est = d.createElement('style');
    est.textContent = `body{margin:0;padding:20px;background:${v('--panel')};color:${v('--tinta')};font:600 18px/1.45 Nunito,"Segoe UI",system-ui,sans-serif}h1{font-size:26px;line-height:1.2;margin:0 0 4px}p{margin:0 0 14px;white-space:pre-wrap}.s{color:${v('--suave')}}.n{border-left:4px solid ${v('--vivo')};padding-left:12px;font-size:20px}.b{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}button{font:inherit;font-weight:800;min-height:44px;padding:4px 16px;border-radius:10px;border:1px solid ${v('--borde-control')};background:${v('--sup')};color:${v('--tinta')};cursor:pointer}button:focus-visible{outline:3px solid ${v('--foco')};outline-offset:2px}`;
    d.head.replaceChildren(est);
    const el = (t, clase) => { const e = d.createElement(t); if (clase) e.className = clase; return e; }, b = (t, f) => { const e = el('button'); e.textContent = t; e.addEventListener('click', f); return e; };
    const p = { tit: el('h1'), min: el('p', 's'), nota: el('p', 'n'), sig: el('p', 's'), pausa: b('', () => correr(!r.anda)) }, fila = el('div', 'b');
    fila.append(b('Paso anterior', () => app.pasoRuta(-1)), p.pausa, b('Paso siguiente', () => app.pasoRuta(1)));
    d.body.replaceChildren(p.tit, p.min, p.nota, fila, p.sig);
    vent = { w, p }; pintar();
  }
  function pintarVentana(l) {
    if (!viva()) return;
    const p = l[r.i], q = l[r.i + 1], v = vent.p;
    pon(v.tit, `${r.i + 1}. ${app.clase.titulo(p)}`); pon(v.min, `${cuenta(l)}${r.anda ? '' : ' Reloj en pausa.'}`); pon(v.nota, p.nota || 'Este paso no tiene nota.');
    pon(v.sig, q ? `Sigue: ${app.clase.titulo(q)}, ${q.min} min${q.t ? ` (${nombreSec(q.s)})` : ''}` : 'Es el último paso.'); pon(v.pausa, r.anda ? 'Pausar el reloj' : 'Seguir con el reloj');
  }

  /* =====================================================================================================
     Armar la clase
     ===================================================================================================== */
  let d = null, nota, lista, total, tit, zPartir, zAgregar, bDar, bImp, bArch, bUndo, bMia, sinNotas = null;
  let b = null, quitado = null, espera = 0; // b: { titulo, paradas, propia }. propia: false mientras es la de una ficha que no se ha guardado como suya
  const decir = (t = '', tipo = 'ok') => { nota.textContent = t; nota.dataset.tipo = tipo; nota.hidden = !t; bUndo.hidden = true; };
  const enSeccion = () => app.modoId !== 'inicio';
  const claveMini = (p) => `mini:${p.s.filter(Boolean).join('-')}|${p.m || ''}|${p.e || ''}`;

  function guardar() {
    clearTimeout(espera); espera = 0;
    if (!b || !b.propia) return true;
    const error = app.claseMia.poner(b);
    if (error) decir(error, 'alerta');
    return !error;
  }
  const pronto = () => { clearTimeout(espera); espera = setTimeout(guardar, 400); };
  function cambio() { guardar(); pintarTodo(); }
  function numeros() {
    total.textContent = S.resumen(b.paradas);
    for (const x of [bDar, bImp, bArch]) x.disabled = !b.paradas.length;
  }

  /* ---------- un paso ---------- */
  function mini(p) {
    const [m] = SECCIONES.find(([x]) => x.id === p.s[0]) || [{ icono: '' }], c = h('span', { class: 'sec-mini', 'aria-hidden': 'true', html: m.icono });
    leerImagen(claveMini(p)).then((blob) => { if (!blob || !c.isConnected) return; const u = URL.createObjectURL(blob), i = h('img', { alt: '', src: u }); i.onload = i.onerror = () => URL.revokeObjectURL(u); c.replaceChildren(i); }).catch(() => {});
    return c;
  }
  const donde = (p) => { const M = MOMENTOS[claveSeccion(p.s[0], p.s[1])], n = p.m && M && M.m[p.m - 1]; return `${nombreSec(p.s)}${p.e ? ' · tal como se veía' : n ? ` · momento «${n.n}»` : ''}`; };
  function tarjeta(p, i) {
    const n = b.paradas.length, quien = app.clase.titulo(p), mover = (x) => () => { b.paradas = S.mover(b.paradas, i, x); cambio(); enfocar(i + x, x < 0 ? 'sube' : 'baja'); decir(`«${quien}» quedó en el lugar ${i + x + 1}.`); };
    const t = h('input', { type: 'text', maxlength: String(LIMITES.tituloPaso), placeholder: nombreSec(p.s), 'aria-label': `Título del paso ${i + 1}`, autocomplete: 'off' }); t.value = p.t || '';
    t.addEventListener('input', () => { const v = t.value.trim(); if (v) p.t = v; else delete p.t; pronto(); });
    const min = h('input', { type: 'number', min: '1', max: String(LIMITES.minutos), step: '1', inputmode: 'numeric', 'aria-label': `Minutos del paso ${i + 1}` }); min.value = String(p.min);
    min.addEventListener('input', () => { const v = Math.round(+min.value); if (v >= 1 && v <= LIMITES.minutos) { p.min = v; numeros(); pronto(); } });
    min.addEventListener('change', () => { min.value = String(p.min); });
    const etapa = h('select', { 'aria-label': `Etapa del paso ${i + 1}`, onchange: () => { p.tipo = +etapa.value; pronto(); } }, ...S.TIPOS.map((x, k) => h('option', { value: String(k) }, x))); etapa.value = String(p.tipo);
    const txt = h('textarea', { rows: '3', maxlength: String(LIMITES.notaPaso), 'aria-label': `Nota privada del paso ${i + 1}`, placeholder: 'Lo que quiere recordar en este paso' }); txt.value = p.nota || '';
    txt.addEventListener('input', () => { const v = txt.value.trim(); if (v) p.nota = v; else delete p.nota; pronto(); });
    const igual = enSeccion() && app.modoId === p.s[0] && (!p.s[1] || app.subId === p.s[1]);
    const mas = h('details', { class: 'sec-mas', open: p === abierta ? '' : null }, h('summary', {}, p.nota ? 'Nota y más opciones ✓' : 'Nota y más opciones'), h('div', { class: 'sec-mas-c' }, txt, h('p', { class: 'ptxt suave' }, 'La nota no se proyecta: se ve en la hoja impresa y en la ventana para el docente.'),
      interruptor('Partir con los nombres tapados', !!p.itr, (v) => { if (v) p.itr = true; else delete p.itr; pronto(); }),
      h('div', { class: 'sec-fila' }, h('button', { class: 'btn mini', onclick: () => { guardar(); cerrarDialogo(); irAlPaso(p); } }, 'Ir a ver este paso'),
        igual ? h('button', { class: 'btn mini', onclick: () => { Object.assign(p, { m: undefined, e: undefined }, vistaDeAhora()); for (const k of ['m', 'e']) if (p[k] === undefined) delete p[k]; sacarMini(p); cambio(); enfocar(i, 'baja'); decir(`El paso ${i + 1} quedó como se ve ahora la escena.`); } }, 'Dejarlo como se ve ahora') : null)));
    mas.addEventListener('toggle', () => { if (mas.open) abierta = p; else if (abierta === p) abierta = null; });
    const ico = (que, dib, rot, f, no) => h('button', { class: 'btn sec-ico', 'data-que': que, title: rot, 'aria-label': rot, disabled: no, html: dib, onclick: f });
    return h('li', { class: 'sec-p', 'data-i': String(i) }, h('span', { class: 'sec-n', 'aria-hidden': 'true' }, String(i + 1)), mini(p),
      h('div', { class: 'sec-c' }, t, h('small', {}, donde(p)), h('div', { class: 'sec-fila' }, h('label', { class: 'sec-min' }, min, 'min'), etapa), mas),
      h('div', { class: 'sec-orden' }, ico('sube', IC.arriba, `Subir «${quien}»`, mover(-1), i === 0), ico('baja', IC.abajo, `Bajar «${quien}»`, mover(1), i === n - 1),
        ico('quita', IC.x, `Quitar «${quien}»`, () => { quitado = { i, p }; b.paradas.splice(i, 1); cambio(); decir(`Se quitó «${quien}».`); bUndo.hidden = false; bUndo.focus({ preventScroll: true }); })));
  }
  let abierta = null;
  function enfocar(i, que) { const li = lista.children[i], x = li && [li.querySelector(`[data-que="${que}"]`), li.querySelector('[data-que="sube"]'), li.querySelector('[data-que="baja"]'), li.querySelector('input')].find((e) => e && !e.disabled); if (x) x.focus({ preventScroll: true }); if (li) li.scrollIntoView({ block: 'nearest' }); }
  // de la lista a la escena, sin entrar al Modo docente
  function irAlPaso(p) { if (p.e) app.estado.abrir(p.e); else { app.irModo(p.s[0], p.s[1]); const M = MOMENTOS[claveSeccion(p.s[0], p.s[1])]; if (p.m && M && M.m[p.m - 1]) app.momentos.llegar(M.m[p.m - 1].haz); } }

  /* ---------- lo que se ve ahora ---------- */
  function vistaDeAhora() {
    const m = app.momentos.estado(), e = app.estado.enlace({ entero: true });
    if (app.ajustes.docente && m.i >= 0 && !app.vista.movida) return { m: m.i + 1 }; // en la sala, un momento sin tocar la cámara se guarda como tal
    return e.startsWith('e1.') && e.length <= LIMITES.enlace ? { e } : {};
  }
  function sacarMini(p) { // 240 px de ancho; queda solo en este equipo y no va en el archivo
    try { const c = imagenDeVista(app, { anchoMax: 240 }); c.toBlob((x) => { if (x) guardarImagen(claveMini(p), x); c.width = c.height = 0; if (x && lista && lista.isConnected && !d.el.hidden) { const i = b.paradas.indexOf(p); if (i >= 0 && lista.children[i]) lista.children[i].querySelector('.sec-mini').replaceWith(mini(p)); } }, 'image/jpeg', 0.8); } catch (_) { /* sin miniatura: queda el dibujo del tema */ }
  }
  async function limpiarMinis() { // las de pasos que ya no están
    const van = new Set(((app.claseMia.leer() || {}).paradas || []).map(claveMini)), t = await enBase('readonly', (s) => s.getAllKeys());
    if (t.ok && t.valor) for (const k of t.valor) if (String(k).startsWith('mini:') && !van.has(k)) borrarImagen(k);
  }
  const lleno = (l) => l.length >= LIMITES.paradas;
  function nuevo(s, extra) { return { s, min: 10, tipo: 0, ...extra }; }
  /** Desde «⋯», mirando la escena: un paso más en la clase propia, sin abrir nada */
  function agregar() {
    if (!enSeccion()) return;
    const c = app.claseMia.leer() || { titulo: 'Mi clase', paradas: [] };
    if (lleno(c.paradas)) { aviso(`Su clase ya tiene ${LIMITES.paradas} pasos, que es el máximo.`, 'alerta', 4000); return; }
    const p = nuevo([app.modoId, app.subId], vistaDeAhora()); sacarMini(p); c.paradas.push(p);
    const error = app.claseMia.poner(c);
    aviso(error || `Agregado a su clase: ${S.resumen(c.paradas)}. Los minutos se cambian en Clase → Secuencia de clase.`, error ? 'alerta' : 'ok', 5000);
  }

  /* ---------- la ventana ---------- */
  const elegirSeccion = (id, rotulo) => h('select', { id, 'aria-label': rotulo }, ...SECCIONES.map(([m, l]) => h('optgroup', { label: m.nombre }, ...l.map((s) => h('option', { value: [m.id, s.id].filter(Boolean).join('/') }, s.nombre)))));
  const aSeccion = (v) => { const [m, s] = v.split('/'); return [m, s || null]; };
  function pintarTodo() {
    lista.replaceChildren(...b.paradas.map(tarjeta)); numeros();
    bMia.hidden = b.propia; tit.closest('label').hidden = false; tit.disabled = !b.propia;
    zPartir.hidden = !!b.paradas.length; zAgregar.hidden = !b.propia;
    if (!zPartir.hidden) pintarPartir();
    pintarAgregar();
  }
  function pintarAgregar() {
    const s = elegirSeccion('secCual', 'Sección para agregar'); if (enSeccion() && [...s.options].some((o) => o.value === [app.modoId, app.subId].filter(Boolean).join('/'))) s.value = [app.modoId, app.subId].filter(Boolean).join('/');
    const mete = (p) => { if (lleno(b.paradas)) { decir(`Una clase puede tener hasta ${LIMITES.paradas} pasos.`, 'alerta'); return; } b.paradas.push(p); cambio(); enfocar(b.paradas.length - 1, 'sube'); decir(`Se agregó «${app.clase.titulo(p)}».`); };
    zAgregar.replaceChildren(h('h3', {}, 'Agregar un paso'), h('div', { class: 'sec-fila' },
      enSeccion() ? h('button', { class: 'btn', id: 'secAhora', onclick: () => { const p = nuevo([app.modoId, app.subId], vistaDeAhora()); sacarMini(p); mete(p); } }, 'Agregar lo que se ve ahora') : null,
      h('span', { class: 'sec-otra' }, s, h('button', { class: 'btn', id: 'secOtra', onclick: () => mete(nuevo(aSeccion(s.value))) }, 'Agregar sección'))),
      enSeccion() ? '' : h('p', { class: 'ptxt suave' }, 'Para guardar una vista exacta (con su ejemplo, su paso y su cámara), abra la sección y vuelva aquí, o use «Agregar esta vista a mi clase» en el Modo docente.'));
  }
  // la lista está vacía: se parte de una plantilla, de una ficha o de la ruta que la clase ya tenía
  function pintarPartir() {
    const s = elegirSeccion('secBase', 'Sección para la plantilla'), f = h('select', { id: 'secFicha', 'aria-label': 'Ficha 5E' }, ...indiceFichas().map(([o, l]) => h('optgroup', { label: `${cursoDe(o)} · ${rotuloOA(o)}` }, ...l.map((k) => h('option', { value: k }, nombreSec(seccionDe(k)))))));
    const aca = enSeccion() ? [app.modoId, app.subId].filter(Boolean) : []; if (aca.length) { if ([...s.options].some((o) => o.value === aca.join('/'))) s.value = aca.join('/'); if ([...f.options].some((o) => o.value === aca.join('-'))) f.value = aca.join('-'); }
    let dur = 45; const guardada = app.claseMia.leer(), a = app.rutaAula(), ruta = guardada && !guardada.paradas.length && a ? a.secciones : null;
    const usar = (paradas, t) => { b.paradas = paradas; if (!guardada) b.titulo = tit.value = t; cambio(); enfocar(0, 'baja'); decir('Lista: cambie los títulos, los minutos y el orden como quiera.'); };
    zPartir.replaceChildren(h('h3', {}, 'Partir con algo ya armado'),
      ruta ? h('div', { class: 'sec-fila' }, h('button', { class: 'btn', onclick: () => usar(ruta.map((x) => nuevo(x)), '') }, `Usar la ruta que ya tiene (${ruta.length} secciones)`)) : '',
      h('div', { class: 'sec-fila' }, h('span', { class: 'sec-rot' }, 'La clase 5E de una ficha'), f, segmentado(DURACIONES.map((x) => [x, `${x} min`]), dur, (v) => { dur = +v; }), h('button', { class: 'btn', id: 'secUsarFicha', onclick: () => usar(S.deFicha(f.value, dur), `${nombreSec(seccionDe(f.value))}, ${dur} minutos`) }, 'Usar')),
      h('div', { class: 'sec-fila' }, h('span', { class: 'sec-rot' }, 'Una plantilla con la sección'), s, ...S.plantillas().map(([id, t]) => h('button', { class: 'btn', 'data-plantilla': id, onclick: () => usar(S.dePlantilla(id, aSeccion(s.value)), t) }, t))));
  }
  function armar() {
    d = crearDialogo('secuencia', 'Secuencia de clase', 'dlg-sec');
    nota = notaEstado('sec-estado'); lista = h('ol', { class: 'sec-lista', 'aria-label': 'Pasos de la clase' }); total = h('p', { class: 'sec-total', role: 'status' });
    tit = h('input', { type: 'text', id: 'secTitulo', maxlength: String(LIMITES.titulo), autocomplete: 'off' }); tit.addEventListener('input', () => { b.titulo = tit.value; pronto(); });
    zPartir = h('section', { class: 'sec-zona' }); zAgregar = h('section', { class: 'sec-zona' });
    bUndo = h('button', { class: 'btn mini', id: 'secDeshacer', hidden: true, onclick: () => { b.paradas.splice(quitado.i, 0, quitado.p); const i = quitado.i; quitado = null; cambio(); enfocar(i, 'quita'); decir('El paso volvió a su lugar.'); } }, 'Deshacer');
    bMia = h('div', { class: 'sec-aviso' }, h('p', { class: 'ptxt' }, 'Es la clase de una ficha. Puede darla así o guardarla como suya para cambiarla.'), h('button', { class: 'btn', id: 'secMia', onclick: hacerMia }, 'Guardarla como mi clase'));
    bDar = h('button', { class: 'btn primario', id: 'secDar', onclick: () => { if (!guardar()) return; const k = b.propia ? 'mia' : b.clave; cerrarDialogo(); dar(k); } }, 'Dar la clase');
    bImp = boton('Imprimir', imprimir); bArch = h('button', { class: 'btn', id: 'secArchivo', onclick: async () => { if (!b.propia) { decir('Guárdela primero como su clase: el archivo lleva la clase completa.', 'alerta'); return; } if (!guardar()) return; const t = await app.claseMia.exportar({ sinNotas: !sinNotas }); if (t) decir(t); } }, 'Guardar en un archivo');
    d.cuerpo.append(h('p', { class: 'ptxt suave' }, 'Ordene la clase en pasos con minutos y proyéctela. Queda guardada solo en este equipo.'), h('label', { class: 'sec-tit' }, h('span', {}, 'Nombre de la clase'), tit), bMia, total, lista, zAgregar, zPartir,
      interruptor('Llevar mis notas en el archivo', false, (v) => { sinNotas = v; }));
    d.pie.append(nota, bUndo, bDar, bImp, bArch, boton('Cerrar', () => cerrarDialogo()));
  }
  // guardar la de una ficha encima de una secuencia propia pide un segundo toque: es trabajo del docente
  function hacerMia(e) {
    const g = app.claseMia.leer(), x = e.currentTarget;
    if (g && g.paradas.length && x.dataset.seguro !== '1') { x.dataset.seguro = '1'; x.textContent = `¿Reemplazar los ${g.paradas.length} pasos de «${g.titulo}»? Toque otra vez`; return; }
    delete x.dataset.seguro; x.textContent = 'Guardarla como mi clase';
    b.propia = true; delete libro.m.mia; if (g && g.paradas.length === 0 && g.titulo) b.titulo = g.titulo; tit.value = b.titulo; // las preguntas y lo demás de la clase guardada se conservan
    if (guardar()) { pintarTodo(); decir(`Guardada como «${b.titulo}».`); tit.focus({ preventScroll: true }); }
  }
  /** ficha: { clave, dur } abre la de esa ficha, sin guardar nada */
  function abrir(origen, { ficha = null } = {}) {
    if (!d) armar();
    app.antesDeVentana();
    abierta = quitado = null;
    const c = app.claseMia.leer();
    b = ficha ? { propia: false, clave: S.claveFicha(ficha.clave, ficha.dur), titulo: `${nombreSec(seccionDe(ficha.clave))}, ${ficha.dur} minutos`, paradas: S.deFicha(ficha.clave, ficha.dur) } : { propia: true, titulo: c ? c.titulo : 'Mi clase', paradas: c ? c.paradas : [] };
    tit.value = b.titulo; const m = bMia.querySelector('button'); delete m.dataset.seguro; m.textContent = 'Guardarla como mi clase';
    pintarTodo(); decir();
    abrirDialogo(d.el, { origen: origen || document.activeElement, foco: b.paradas.length ? bDar : zAgregar.querySelector('button'), alCerrar: () => { if (espera) guardar(); lista.replaceChildren(); zAgregar.replaceChildren(); zPartir.replaceChildren(); b = quitado = abierta = null; limpiarMinis(); app.despertar(); } });
  }

  /* ---------- la hoja: por si no hay proyector ---------- */
  function preguntaDe(p) { const suya = app.preguntas.primera(claveSeccion(p.s[0], p.s[1])); if (suya !== undefined) return suya; const M = MOMENTOS[claveSeccion(p.s[0], p.s[1])], q = M && M.p && !(M.p.de || '').startsWith('cierre') ? resolverPregunta(M.p, { ticket: BANCO }) : null; return q && q.r ? q.q : null; }
  async function imprimir() {
    guardar();
    const l = b.paradas, titulo = b.titulo, hechas = new Set(), abiertas = new Set(), fotos = await Promise.all(l.map((p) => leerImagen(claveMini(p)).catch(() => null))), urls = fotos.map((x) => (x ? URL.createObjectURL(x) : null));
    const filas = l.map((p, i) => {
      const q = preguntaDe(p), nueva = q && !hechas.has(q); if (nueva) hechas.add(q);
      const url = `${app.compartir.base}#${p.e || p.s.filter(Boolean).join('-')}`, otra = !abiertas.has(url); abiertas.add(url); // cinco pasos en la misma escena llevan un solo código
      return h('tr', {}, h('td', { class: 'hs-n' }, h('b', {}, String(i + 1)), h('span', {}, `${p.min} min`)),
        h('td', {}, h('h2', {}, app.clase.titulo(p)), h('p', { class: 'hs-d' }, [p.tipo && S.TIPOS[p.tipo] !== p.t ? S.TIPOS[p.tipo] : '', donde(p), p.itr ? 'con los nombres tapados' : '', p.h === 'ticket' ? 'ticket de salida' : p.h ? 'código QR para el curso' : ''].filter(Boolean).join(' · ')), p.nota ? h('p', { class: 'hs-nota' }, p.nota) : null, nueva ? h('p', {}, h('b', {}, 'Pregunta: '), q) : null),
        h('td', { class: 'hs-f' }, urls[i] ? h('img', { alt: '', src: urls[i] }) : null),
        h('td', { class: 'hs-q' }, otra ? app.compartir.dibujo(url, app.clase.titulo(p)) : null));
    });
    await imprimirHoja(h('article', { class: 'hf hs' }, h('header', {}, h('h1', {}, titulo), h('p', {}, S.resumen(l))), h('table', {}, h('tbody', {}, ...filas)), h('div', { class: 'hf-notas' }, h('h2', {}, 'Notas')), h('footer', {}, 'El código abre la escena en la app web (el celular necesita internet). Espacio Molecular 3D.')), { clase: 'hoja-ficha', alFallar: () => decir('Aquí no se puede imprimir.', 'alerta') });
    urls.forEach((u) => u && URL.revokeObjectURL(u));
  }

  /* ---------- arranque: si la app se recargó en plena clase, vuelve a su paso con el reloj en pausa ---------- */
  app.secuencia = { abrir, agregar, dar, porSeguir, alModo, enPaso, pintar, correr, estado: () => (r ? { clave, i: r.i, anda: r.anda, gasto: r.gasto.slice(), dando: dando() } : null), get ventana() { return viva() && vent.w; } };
  if (app.ajustes.docente && libro.activa) {
    const sec = deClave(libro.activa), g = libro.m[libro.activa];
    if (sec) { clave = libro.activa; r = S.ajustar({ i: g.i, gasto: g.gasto.slice(), anda: false, ult: 0 }, sec.paradas.length); app.clase.retomar(clave === 'mia' ? null : sec, r.i); pintar(); }
  }
  for (const ev of ['pagehide', 'visibilitychange']) window.addEventListener(ev, () => { if (dando() && (ev === 'pagehide' || document.hidden)) anotar(); });
  window.addEventListener('pagehide', cerrarVentana);
}
