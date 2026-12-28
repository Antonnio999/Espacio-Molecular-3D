// «Compartir esta vista» (1.5.0, bloque E, tecla Q): un código QR y un enlace que abren la misma escena, tal como se ve ahora. Todo se hace aquí,
// sin internet: el enlace se arma en estado_calc.js y el QR en qr_calc.js. El QR es siempre negro sobre blanco, con su orilla blanca, en los 6 temas:
// hay lectores que no leen un código claro sobre fondo oscuro.
import { h, IC, aviso, abrirDialogo, cerrarDialogo, crearDialogo, segmentado, copiarTexto, escribiendo, notaEstado } from './ui.js';
import { guardarComo, fechaArchivo } from './almacen.js';
import { SITIO } from './versiones.js';
import { codigoQR, trazoQR } from './qr_calc.js';
import { escribirEnlace, huella, direccionBase, TOPE } from './estado_calc.js';
import { ATOMOS_QR } from './armado_calc.js';

export const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path class="ic-p" d="M7 7h.01M17 7h.01M7 17h.01M14.5 14.5h.01M19.5 14.5h.01M17 17h.01M14.5 19.5h.01M19.5 19.5h.01"/></svg>';
const MAX_GRUPOS = 6;

export function iniciarCompartir(app) {
  const $ = (id) => document.getElementById(id), base = direccionBase(location.href, SITIO), enWeb = base !== SITIO || location.href.startsWith(SITIO);
  let hoja = null, grande = null, entero = true, ahora = null;

  const nombreEscena = () => app.nombreSeccion(app.modoId, app.subId);
  const ejemplo = () => { const c = app.carrusel; return c && c.isConnected && c.items ? c.items.find((x) => x.id === c.valor()) || null : null; };
  // con «Interrogar» encendido no se escribe el nombre del ejemplo: es justo lo que se está preguntando
  const nombreEjemplo = (x, i) => (app.interrogar.activo ? `ejemplo ${i + 1}` : x.t);
  function incluye(e) {
    const l = [], x = ejemplo(), n = (e.controles || []).length;
    if (e.ejemplo !== undefined && x) l.push(nombreEjemplo(x, app.carrusel.items.indexOf(x)));
    if (e.paso) l.push(`el paso ${e.paso.n + 1}`);
    if (n) l.push(n === 1 ? 'un control' : `${n} controles`);
    if (e.armado) l.push(cuantosAtomos(e.armado.atomos.length));
    if (e.letreros) l.push(e.letreros === 'ninguno' ? 'sin letreros' : 'letreros al pasar');
    if (e.sinNombres) l.push('sin nombres');
    if (e.camara) l.push('la cámara donde está');
    return l;
  }

  const cuantosAtomos = (n) => (n === 1 ? 'el átomo que hay en el espacio' : `los ${n} átomos que hay en el espacio`);
  // «no lleva…», según lo que de verdad va en el enlace
  const noLleva = (armado) => `${enWeb ? '' : 'Abre la app en la web, así que el celular necesita internet. '}${armado ? 'Lleva lo que hay armado en el Laboratorio, con su forma y sus enlaces. No lleva su nombre ni su avance.' : 'No lleva su nombre, su avance ni lo que haya armado a mano.'}`;

  /* ---------- el código ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function dibujo(url, de) {
    const q = codigoQR(url); if (!q) return null;
    const { d, lado } = trazoQR(q), s = document.createElementNS(NS, 'svg'), r = document.createElementNS(NS, 'rect'), p = document.createElementNS(NS, 'path');
    for (const [e, a] of [[s, { viewBox: `0 0 ${lado} ${lado}`, role: 'img', 'aria-label': `Código QR: abre ${de}`, 'shape-rendering': 'crispEdges', class: 'qr', style: `--n:${lado}px;stroke:none` }], [r, { width: lado, height: lado, style: 'fill:#fff;stroke:none' }], [p, { d, style: 'fill:#000;stroke:none' }]]) for (const k in a) e.setAttribute(k, a[k]);
    s.append(r, p);
    return s;
  }
  function pintarQR(cx, url, x, y, lado) { // en un lienzo, para guardar o imprimir: cuadros de píxeles enteros
    const q = codigoQR(url), n = q.lado + 8, k = Math.floor(lado / n), o = Math.floor((lado - k * n) / 2);
    cx.fillStyle = '#FFFFFF'; cx.fillRect(x, y, lado, lado); cx.fillStyle = '#000000';
    for (let j = 0; j < q.lado; j++) for (let i = 0; i < q.lado; i++) if (q.en(i, j)) cx.fillRect(x + o + (i + 4) * k, y + o + (j + 4) * k, k, k);
  }
  const linea = (cx, t, x, y, ancho, px, peso = 800) => { let k = px; do { cx.font = `${peso} ${k}px Nunito, sans-serif`; k -= 1; } while (cx.measureText(t).width > ancho && k > 12); cx.fillText(t, x, y); };
  const lienzo = (w, al) => { const c = h('canvas', { width: w, height: al }), cx = c.getContext('2d'); cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, w, al); cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; return [c, cx]; };
  async function guardar(c, nombre) {
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), res = blob && await guardarComo(`${nombre} ${fechaArchivo()}.png`, blob, 'image/png', '.png', 'Imagen PNG');
    if (res) decir(res === 'dialogo' ? 'Imagen guardada.' : 'Imagen guardada en la carpeta Descargas.');
  }
  function imagenQR(url, titulo) {
    const [c, cx] = lienzo(1080, 1240);
    pintarQR(cx, url, 0, 0, 1080); cx.fillStyle = '#17202E';
    linea(cx, titulo, 540, 1130, 1000, 46); linea(cx, base.replace(/^https?:\/\/|\/$/g, ''), 540, 1190, 1000, 26, 600);
    return c;
  }

  /* ---------- la ventana ---------- */
  let nota, caja, abre, enlace, bCopiar, bAmpliar, bGuarda, dir, sTodo, bGrupos, vGrupos, vUno, pegar, zPegar, sale;
  const decir = (t, tipo = 'ok') => { nota.textContent = t; nota.dataset.tipo = tipo; nota.hidden = !t; };
  function armar() {
    hoja = crearDialogo('compartir', 'Compartir esta vista', 'cmp-caja');
    caja = h('div', { class: 'cmp-qr' }); abre = h('p', { class: 'ptxt cmp-abre' });
    enlace = h('input', { id: 'cmpEnlace', class: 'cmp-enlace', type: 'text', readonly: '', 'aria-label': 'Enlace a esta vista', onfocus: () => enlace.select() });
    sTodo = segmentado([['todo', 'Tal como está'], ['seccion', 'Solo la sección']], 'todo', (v) => { entero = v === 'todo'; pintar(); });
    bCopiar = h('button', { class: 'btn primario', 'data-foco': '', onclick: copiar }, 'Copiar enlace');
    bAmpliar = h('button', { class: 'btn', onclick: () => ampliar() }, 'Ampliar para la sala'); bGuarda = h('button', { class: 'btn', onclick: () => guardar(imagenQR(ahora.url, nombreEscena()), `QR ${nombreEscena()}`) }, 'Guardar imagen');
    const bEnviar = typeof navigator.share === 'function' ? h('button', { class: 'btn cmp-enviar', onclick: async () => { try { await navigator.share({ title: `${nombreEscena()} · Espacio Molecular 3D`, url: ahora.url }); } catch (_) { /* la persona se arrepintió */ } } }, 'Enviar…') : null;
    bGrupos = h('button', { class: 'btn', onclick: () => verGrupos(true) }, 'Un ejemplo por grupo');
    dir = h('p', { class: 'ptxt suave cmp-dir' });
    nota = notaEstado('cmp-nota');
    // «Pegar un enlace»: sirve sin internet, también en la app de Windows y en el archivo suelto
    pegar = h('input', { id: 'cmpPegar', class: 'cmp-enlace', type: 'text', placeholder: 'Pegue aquí el enlace', 'aria-label': 'Enlace para abrir', autocomplete: 'off', spellcheck: 'false', maxlength: String(TOPE + 400) });
    zPegar = h('details', { class: 'cmp-pegar' }, h('summary', {}, 'Abrir un enlace que me dieron'), h('div', { class: 'cmp-fila' }, pegar, h('button', { class: 'btn', onclick: irAPegado }, 'Abrir')));
    vUno = h('div', { class: 'cmp-uno' }, caja, h('div', { class: 'cmp-datos' }, abre, sTodo, enlace, h('div', { class: 'cmp-fila' }, bCopiar, bEnviar, bAmpliar, bGuarda, bGrupos), dir, zPegar));
    vGrupos = h('div', { class: 'cmp-grupos', hidden: true });
    hoja.cuerpo.append(vUno, vGrupos); hoja.pie.append(nota); hoja.pie.classList.add('cmp-pie');
  }
  const urlDe = (s) => `${base}#${s}`;
  function pintar() {
    const e = app.estado.leer(); let s = app.estado.enlace({ entero });
    // lo armado puede no caber ni en el enlace: se mira en el enlace mismo, para no prometer algo que no va
    const n = entero && e.armado ? e.armado.atomos.length : 0, va = n > 0 && !!app.estado.leerEnlace(s).estado.armado, sobra = n > 0 && !va;
    if (sobra) s = app.estado.enlace({ entero: false });
    const l = entero && !sobra ? incluye(e) : [];
    ahora = { url: urlDe(s) };
    const q = sobra ? null : dibujo(ahora.url, nombreEscena());
    caja.replaceChildren(q || h('p', { class: 'ptxt' }, sobra ? `Hay ${n} átomos en el espacio: son demasiados para un enlace. Para llevarlos, guarde la construcción en un archivo (en «Leer», pestaña Acciones), o deje menos átomos. El enlace abre el Laboratorio sin ellos.`
      : va ? `Hay ${n} átomos en el espacio: son muchos para un código que se lea bien. Copie el enlace, que sí los lleva, o deje menos átomos (caben unos ${ATOMOS_QR}).`
        : 'Esta vista tiene demasiados cambios para un código que se lea de lejos. Elija «Solo la sección» o copie el enlace.'));
    bAmpliar.disabled = bGuarda.disabled = !q; dir.textContent = noLleva(va);
    abre.replaceChildren('Abre ', h('b', {}, nombreEscena()), l.length ? ` con ${l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0]}.` : '.');
    enlace.value = ahora.url; sTodo.poner(entero ? 'todo' : 'seccion');
    bGrupos.hidden = !(app.carrusel && app.carrusel.isConnected && app.carrusel.items && app.carrusel.items.length > 1);
    return q;
  }
  async function copiar() {
    const ok = await copiarTexto(ahora.url);
    if (ok) decir('Enlace copiado.'); else { decir('No se pudo copiar solo. El enlace quedó marcado: cópielo con Ctrl + C o manténgalo apretado.', 'alerta'); enlace.focus(); enlace.select(); }
  }
  async function irAPegado() {
    const r = app.estado.leerEnlace(pegar.value);
    if (!r) { decir('Ese texto no es un enlace de Espacio Molecular 3D.', 'alerta'); pegar.focus(); pegar.select(); return; }
    const t = pegar.value; pegar.value = ''; cerrarDialogo();
    await abrirEnlace(t);
  }

  /* ---------- pantalla completa, para leerlo desde el fondo de la sala ---------- */
  function ampliar() {
    if (!hoja) armar();
    if (!pintar()) { if (hoja.el.hidden) abrir({ sala: false }); return; }
    if (!grande) {
      const x = h('button', { class: 'dlg-x cmpg-x', title: 'Cerrar (Esc)', 'aria-label': 'Cerrar', 'data-foco': '', html: IC.x, onclick: () => cerrarDialogo() });
      grande = h('div', { id: 'compartirGrande', class: 'dlg cmpg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Código QR de esta vista', hidden: true }, h('div', { class: 'cmpg-qr' }), h('div', { class: 'cmpg-txt' }, h('b', {}), h('span', {}, 'Apunte con la cámara del celular'), h('button', { class: 'btn', onclick: () => abrir({ sala: false }) }, 'Más opciones')), x);
      app.raiz.append(grande);
    }
    grande.querySelector('.cmpg-qr').replaceChildren(dibujo(ahora.url, nombreEscena())); grande.querySelector('.cmpg-txt b').textContent = nombreEscena();
    abrirDialogo(grande, { teclas, alCerrar: () => app.despertar() });
  }

  /* ---------- la misma escena, un ejemplo por grupo (hasta 6), en una hoja para imprimir ---------- */
  let elegidos = [];
  // en «Elementos en el entorno» cada ejemplo es una sección
  const urlGrupo = (it) => { const e = app.estado.leer(), propia = app.carrusel.valor() === app.subId; return urlDe(escribirEnlace(`${app.modoId}${app.subId ? `-${propia ? it.id : app.subId}` : ''}`, { ejemplo: propia ? undefined : huella(String(it.id)), letreros: e.letreros, sinNombres: e.sinNombres })); };
  function verGrupos(si) {
    vUno.hidden = si; vGrupos.hidden = !si; decir('');
    if (!si) { bGrupos.focus({ preventScroll: true }); return; }
    const items = app.carrusel.items; elegidos = items.slice(0, MAX_GRUPOS);
    const chips = h('div', { class: 'cmp-chips', role: 'group', 'aria-label': 'Ejemplos, uno por grupo' }), muestra = h('div', { class: 'cmp-muestra' });
    const pinta = () => {
      for (const b of chips.children) { const si_ = elegidos.some((x) => String(x.id) === b.dataset.id); b.setAttribute('aria-pressed', String(si_)); b.disabled = !si_ && elegidos.length >= MAX_GRUPOS; }
      muestra.replaceChildren(...elegidos.map((x, i) => h('figure', { class: 'cmp-ficha' }, dibujo(urlGrupo(x), `el ejemplo del grupo ${i + 1}`), h('figcaption', {}, h('b', {}, `Grupo ${i + 1}`), h('span', {}, nombreEjemplo(x, items.indexOf(x)))))));
      for (const b of [bImp, bGua]) b.disabled = !elegidos.length;
    };
    const bImp = h('button', { class: 'btn primario', onclick: () => imprimir(hojaGrupos()) }, 'Imprimir'), bGua = h('button', { class: 'btn', onclick: () => guardar(hojaGrupos(), `QR por grupo ${nombreEscena()}`) }, 'Guardar imagen'), bVol = h('button', { class: 'btn', onclick: () => verGrupos(false) }, 'Volver');
    chips.append(...items.map((x, i) => h('button', { class: 'chip', 'data-id': String(x.id), onclick: () => { const k = elegidos.indexOf(x); if (k >= 0) elegidos.splice(k, 1); else elegidos = items.filter((y) => y === x || elegidos.includes(y)); pinta(); } }, nombreEjemplo(x, i))));
    vGrupos.replaceChildren(h('p', { class: 'ptxt' }, 'Cada grupo recibe un código con un ejemplo distinto de ', h('b', {}, nombreEscena()), `. Elija hasta ${MAX_GRUPOS}.`), chips, h('div', { class: 'cmp-fila' }, bImp, bGua, bVol), muestra);
    pinta(); bImp.focus({ preventScroll: true });
  }
  function hojaGrupos() { // una hoja A4 a 150 puntos por pulgada
    const [c, cx] = lienzo(1240, 1754), items = app.carrusel.items;
    cx.fillStyle = '#17202E'; linea(cx, nombreEscena(), 620, 92, 1120, 44); linea(cx, 'Apunte con la cámara del celular al código de su grupo.', 620, 134, 1120, 24, 600);
    elegidos.forEach((x, i) => { const X = 60 + (i % 2) * 570, Y = 160 + Math.floor(i / 2) * 520; pintarQR(cx, urlGrupo(x), X + 70, Y, 410); cx.fillStyle = '#17202E'; linea(cx, `Grupo ${i + 1}`, X + 275, Y + 440, 500, 32); linea(cx, nombreEjemplo(x, items.indexOf(x)), X + 275, Y + 476, 500, 24, 600); cx.strokeStyle = '#C6CEDA'; cx.lineWidth = 2; cx.strokeRect(X + 10, Y + 2, 530, 500); });
    cx.fillStyle = '#4A566A'; linea(cx, `Espacio Molecular 3D · ${base.replace(/^https?:\/\/|\/$/g, '')}`, 620, 1732, 1120, 22, 600);
    return c;
  }
  function imprimir(c) {
    if (sale) sale.remove();
    const img = h('img', { alt: '', src: c.toDataURL('image/png') });
    sale = h('div', { id: 'hojaImprimir' }, img); document.body.append(sale);
    const fin = () => { window.removeEventListener('afterprint', fin); if (sale) { sale.remove(); sale = null; } };
    window.addEventListener('afterprint', fin);
    (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => { try { window.print(); } catch (_) { fin(); decir('Aquí no se puede imprimir. Guarde la imagen e imprímala desde la carpeta.', 'alerta'); } });
  }

  /* ---------- abrir ---------- */
  // con una ventana abierta las teclas llegan aquí: Enter abre lo pegado y la misma Q cierra, salvo que se esté escribiendo
  const teclas = (e) => { if (e.key === 'Enter' && pegar && e.target === pegar) { irAPegado(); return true; } if (e.key.toLowerCase() !== 'q' || e.ctrlKey || e.metaKey || e.altKey || escribiendo(e)) return false; cerrarDialogo(); return true; };
  function abrir({ pegar: solo = false, sala = !!app.ajustes.docente && !solo } = {}) {
    if (app.modoId === 'inicio' && !solo) { aviso('Entre primero a una sección: el código abre lo que se ve en ella.', 'info', 3600); return; }
    if (sala) { ampliar(); return; }
    if (!hoja) armar();
    vUno.hidden = false; vGrupos.hidden = true; decir(''); entero = true;
    hoja.caja.classList.toggle('cmp-solo-pegar', solo); zPegar.open = solo;
    if (!solo) pintar();
    abrirDialogo(hoja.el, { foco: solo ? pegar : bCopiar, teclas, alCerrar: () => { caja.replaceChildren(); vGrupos.replaceChildren(); app.despertar(); } });
  }
  /** Abre un enlace y cuenta qué pasó. false: no es de la app */
  async function abrirEnlace(t) {
    const r = await app.estado.abrir(t);
    if (r && r.incompleto) aviso('El enlace venía incompleto: se abrió la sección desde el principio.', 'info', 5200);
    else if (r && r.prestado) aviso('Esto es lo que le compartieron. Lo que usted tenía armado está guardado y vuelve al salir del Laboratorio.', 'info', 7000);
    return r;
  }
  $('btnCompartir').addEventListener('click', () => abrir());
  // alguien pega otro enlace con la app abierta
  window.addEventListener('hashchange', () => { if (app.estado.leerEnlace(location.hash)) { cerrarDialogo(); abrirEnlace(location.hash); } });
  app.compartir = { abrir, abrirEnlace, url: ({ entero: e = true } = {}) => urlDe(app.estado.enlace({ entero: e })), base, dibujo, get codigo() { return ahora && ahora.url; } };
  return app.compartir;
}
