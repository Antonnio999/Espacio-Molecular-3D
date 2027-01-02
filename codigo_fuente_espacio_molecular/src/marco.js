// El marco de la pantalla (1.4.0): riel a la izquierda, panel «Leer», una hoja a la derecha y la barra de abajo.
// En el celular no hay riel: sus mismos botones pasan a la fila de arriba y a la de abajo. Aquí se reparten los botones,
// se abren y cierran los recuadros y se mide lo que ocupan; el dibujo está en plantilla.html y la zona libre en area_calc.js.
import { htmlReal } from './tapar_dom.js';
import { ventanita, cerrarVentanitas, VERTICAL, ACOSTADO, SALA } from './ui.js';
import { leer, escribir } from './almacen.js';
import { iniciarAnchoPanel } from './panel_ancho.js';
import { iniciarHojaAtomos } from './hoja_atomos.js';
import { alSoltarHoja } from './toque_calc.js';

const $ = (id) => document.getElementById(id);
const CLAVE_ACOSTADO = 'panel-acostado'; // celular acostado: 'abierto' o 'plegado' (viene de la 1.3.0)
const CLAVE_PANEL = 'panel-tamano';      // { escritorio, sala }: 'resumen', 'completo' o 'cerrado'
// controles del panel sin los que la sección no se puede usar: ahí «Leer» parte completo
const TRABAJO = '.pal-b, .nom-rejilla, [data-trabajo]';

export function iniciarMarco(app) {
  const raiz = app.raiz, panel = $('panel'), cab = panel.querySelector('.panel-cab'), riel = $('arribaIzq'), ctl = $('vistaCtl'), pie = $('pie'), inferior = $('inferior');
  const bLeer = $('btnVolver'), bHoja = $('btnHoja'), bMas = $('btnMas'), bSec = $('btnSecciones'), bPanel = $('btnPanel'), bPreg = $('preguntasBtn');
  const compacto = () => VERTICAL.matches || ACOSTADO.matches;
  app.compacto = compacto;
  const atomos = iniciarHojaAtomos(app, pie), [bAtomos, bInfo] = atomos.botones;

  /* ---------- dónde va cada botón ---------- */
  const caja = $('masCaja');
  ventanita(bMas, caja);
  // al elegir algo, «Más» se cierra; acercar, alejar, el piso, los letreros y el sonido se pueden tocar varias veces seguidas
  caja.addEventListener('click', (e) => { const b = e.target.closest('.vbtn'); if (b && !b.matches('#btnAcercar, #btnAlejar, #btnPiso, #btnLetreros, #btnSonido')) cerrarVentanitas($('claseCaja')); });
  function repartir() {
    const cel = compacto(), vista = [$('btnCentrar'), $('btnLetreros'), $('btnSonido'), $('btnPresentar')];
    if (cel) { pie.append(bLeer, bAtomos, bInfo, bHoja, bPreg); ctl.before(cab); } else { $('btnCasa').after(bLeer, bHoja, bPreg); panel.prepend(cab); }
    if (VERTICAL.matches) caja.prepend(...vista); else bMas.before(...vista);
    if (cel) caja.prepend($('btnBuscar'), $('btnCalma')); else { $('btnCasa').after($('btnBuscar')); $('btnPiso').before($('btnCalma')); } // en el celular, buscar y «Necesito calma» son lo primero de «Más»
    pie.hidden = !cel;
  }

  /* ---------- panel «Leer»: cerrado (clase oculto), resumen (clase plegado) o completo ---------- */
  const tamano = () => (panel.classList.contains('oculto') ? 'cerrado' : panel.classList.contains('plegado') ? 'resumen' : 'completo');
  const poner = (t) => { panel.classList.toggle('oculto', t === 'cerrado'); panel.classList.toggle('plegado', t !== 'completo'); pintarPanel(); };
  function pintarPanel() {
    const t = tamano();
    bLeer.setAttribute('aria-expanded', String(t !== 'cerrado'));
    bPanel.setAttribute('aria-expanded', String(t === 'completo'));
    bPanel.textContent = t === 'completo' ? 'Leer menos' : 'Leer más';
  }
  // en el celular, abrir o cerrar una hoja corre la vista, pero nunca pierde el giro ni el acercamiento de la persona
  const correrVista = () => { if (app.libreCfg && !compacto()) app.reencuadrar(); else app.zonaCambio(); };
  app.panelTamano = tamano;
  app.panelEn = (t) => {
    if (compacto() && t === 'resumen') t = 'completo'; // en el celular «Leer» es una hoja: abierta o cerrada
    if (t === tamano()) return;
    if (t !== 'cerrado') { app.dejarLugar('panel', t); ancho.alAbrir(t); }
    poner(t);
    marco.medir();
    correrVista();
  };
  app.plegarPanel = () => { if (compacto()) app.panelEn('cerrado'); };
  // Un recuadro por lado y, en el celular, uno solo en toda la pantalla: antes de abrir uno se cierran los que estorban
  app.dejarLugar = (quien, t) => {
    const cel = compacto();
    if (quien !== 'preguntas' && (cel || t === 'completo')) app.anuncio.cerrarPreguntas();
    if (quien !== 'panel') { if (cel) app.panelEn('cerrado'); else if (quien === 'preguntas' && tamano() === 'completo') app.panelEn('resumen'); }
    if (cel && quien !== 'hoja') app.abrirHoja(false);
    if (cel && quien !== 'atomos') atomos.abrir(false);
    if (quien !== 'ficha' && (cel || quien === 'hoja') && !$('ficha').hidden) app.ficha.ocultar();
  };
  const recordar = () => {
    if (raiz.classList.contains('docente')) return; // lo que se abre en la sala no cambia cómo parte el modo normal
    if (ACOSTADO.matches) escribir(CLAVE_ACOSTADO, tamano() === 'cerrado' ? 'plegado' : 'abierto');
    else if (!compacto()) escribir(CLAVE_PANEL, { ...leer(CLAVE_PANEL, {}), [SALA.matches ? 'sala' : 'escritorio']: tamano() });
  };
  const deEntrada = () => {
    if (app.modoActivo && app.modoActivo.abreLeer) return 'completo'; // la sección es su lista (Desafíos): entra abierta
    if (ACOSTADO.matches) return leer(CLAVE_ACOSTADO, null) === 'abierto' ? 'completo' : 'cerrado';
    if (compacto()) return 'cerrado';
    if (panel.querySelector(TRABAJO)) return 'completo';
    const g = leer(CLAVE_PANEL, null) || {};
    return SALA.matches ? g.sala || 'cerrado' : g.escritorio || 'resumen';
  };
  const ancho = iniciarAnchoPanel(app, { trabajo: () => !!panel.querySelector(TRABAJO), recordar });
  $('btnOcultar').addEventListener('click', () => { app.panelEn('cerrado'); recordar(); bLeer.focus({ preventScroll: true }); });
  bPanel.addEventListener('click', () => { app.panelEn(tamano() === 'completo' ? 'resumen' : 'completo'); recordar(); });
  bLeer.addEventListener('click', () => {
    const t = tamano();
    if (compacto() && t === 'cerrado') app.anuncio.despejar();
    app.panelEn(compacto() ? (t === 'cerrado' ? 'completo' : 'cerrado') : t === 'resumen' ? 'completo' : 'resumen');
    recordar();
    if (tamano() !== 'cerrado') (compacto() ? $('btnOcultar') : bPanel).focus({ preventScroll: true });
  });
  // «Animar» y «Reaccionar» necesitan la escena a la vista: el panel completo se achica a resumen (no se cierra)
  $('barra').addEventListener('click', (e) => { if (!compacto() && tamano() === 'completo' && e.target.closest('.baccion') && !panel.querySelector(TRABAJO)) app.panelEn('resumen'); });
  // resumen: el primer párrafo de la explicación
  const resumen = $('panelResumen');
  let escrito = null;
  const pintarResumen = () => {
    const todos = [...$('panelCuerpo').querySelectorAll('.ptxt')].filter((x) => !x.closest('[hidden], .preg') && x.textContent.trim().length > 20);
    const p = todos.find((x) => !x.classList.contains('suave')) || todos[0], t = p ? htmlReal(p) : '';
    if (t !== escrito) { escrito = t; resumen.innerHTML = t; resumen.hidden = !t; }
  };
  let pedido = 0;
  new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; pintarResumen(); }); }).observe($('panelCuerpo'), { childList: true, subtree: true, characterData: true });

  /* ---------- hoja de la derecha: Lewis, ficha, tablero o gráfico ---------- */
  let hoja = null, ojoHoja = null; // { el, nombre, corto, icono, alCambiar }
  const abierta = () => !!hoja && !hoja.el.hidden && !hoja.el.classList.contains('oculto');
  function pintarHoja() {
    bHoja.hidden = !hoja;
    if (!hoja) return;
    bHoja.disabled = hoja.el.hidden; // una hoja sin contenido no se abre
    bHoja.setAttribute('aria-expanded', String(abierta()));
    bHoja.title = hoja.el.hidden ? `${hoja.nombre}: todavía no hay nada que mostrar` : hoja.nombre;
    bHoja.setAttribute('aria-label', bHoja.title);
  }
  // Cada sección anuncia su hoja al crearla. Abierta o cerrada va en la clase oculto; hidden es «todavía sin contenido»
  app.ponerHoja = (d) => {
    if (ojoHoja) { ojoHoja.disconnect(); ojoTam.unobserve(hoja.el); }
    hoja = d; ojoHoja = null;
    if (hoja) {
      bHoja.innerHTML = `${hoja.icono}<span class="rb-t">${hoja.corto}</span>`;
      ojoHoja = new MutationObserver(() => { pintarHoja(); marco.medir(); });
      ojoHoja.observe(hoja.el, { attributes: true, attributeFilter: ['class', 'hidden'] });
      ojoTam.observe(hoja.el);
    }
    pintarHoja();
  };
  app.quitarHoja = (el) => { if (hoja && hoja.el === el) app.ponerHoja(null); };
  app.hojaAbierta = abierta;
  app.abrirHoja = (si, { foco = false } = {}) => {
    if (!hoja || hoja.el.classList.contains('oculto') === !si || (si && hoja.el.hidden)) return;
    if (si) app.dejarLugar('hoja');
    hoja.el.classList.toggle('oculto', !si);
    pintarHoja();
    if (hoja.alCambiar) hoja.alCambiar(si);
    marco.medir();
    correrVista();
    if (foco) { const b = si ? hoja.el.querySelector('.hoja-x') : bHoja; if (b) b.focus({ preventScroll: true }); }
  };
  bHoja.addEventListener('click', () => { if (compacto() && !abierta()) app.anuncio.despejar(); app.abrirHoja(!abierta(), { foco: true }); });

  /* ---------- volver a la escena con un solo toque (1.7.0) ---------- */
  // cierra la hoja que esté encima de la escena; dice si había alguna
  app.cerrarHojas = () => {
    if (!compacto() || raiz.classList.contains('docente') || raiz.classList.contains('en-portada')) return false;
    if (atomos.abierta()) { atomos.abrir(false); return true; }
    if (app.anuncio.cerrarPreguntas()) return true;
    if (!$('ficha').hidden) { app.ficha.ocultar(); return true; }
    if (abierta()) { app.abrirHoja(false); return true; }
    if (tamano() !== 'cerrado') { app.panelEn('cerrado'); recordar(); return true; }
    return false;
  };
  // un toque corto en la escena, donde no hay nada que tocar, cierra la hoja. Girar o acercar la deja abierta
  let baja = null;
  const lienzo = app.renderer.domElement;
  lienzo.addEventListener('pointerdown', (e) => { if (!app.toque.reenvia) baja = [e.clientX, e.clientY]; }, true);
  window.addEventListener('pointerup', (e) => {
    const b = baja; baja = null;
    if (!b || e.target !== lienzo || app.toque.usado || (app.pizarra && app.pizarra.activa)) return;
    if (e.pointerType === 'touch' ? app.toque.corto() : Math.hypot(e.clientX - b[0], e.clientY - b[1]) < 5) app.cerrarHojas();
  });

  /* ---------- secciones del módulo: se abren desde el título ---------- */
  const secciones = $('secciones');
  ventanita(bSec, secciones);
  app.ponerSecciones = (linea) => {
    secciones.replaceChildren(...(linea ? [linea] : []));
    secciones.hidden = true; bSec.setAttribute('aria-expanded', 'false');
    bSec.disabled = !linea;
    bSec.title = linea ? 'Ver las secciones de este módulo' : '';
    if (linea) linea.addEventListener('click', (e) => { if (e.target.closest('.hito')) { const conTecla = !e.detail; cerrarVentanitas(); if (conTecla) setTimeout(() => bSec.focus({ preventScroll: true }), 60); } }, true);
  };
  bSec.addEventListener('click', () => {
    if (secciones.hidden) return;
    const s = secciones.querySelector('[aria-selected="true"]');
    if (s) { s.scrollIntoView({ block: 'nearest' }); s.focus({ preventScroll: true }); }
  });

  /* ---------- medidas que usa la hoja de estilos ---------- */
  const marco = {
    medir() {
      const A = raiz.getBoundingClientRect(), S = raiz.style;
      if (!A.width || raiz.classList.contains('en-portada')) return;
      ancho.pintar();
      const rect = (e) => { if (!e || e.hidden || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return r.height > 1 ? r : null; };
      const px = (k, v) => { const t = `${Math.round(v)}px`; if (S.getPropertyValue(k) !== t) S.setProperty(k, t); };
      const cel = compacto();
      // piso: hasta dónde llega lo de abajo (barra, fila de botones, barra rápida y ecuación); sobre: también la frase
      let piso = A.bottom;
      for (const e of inferior.children) {
        if (e.id === 'fraseCaja') continue;
        for (const x of e.matches('[data-reserva-abajo]') ? e.children : [e]) { const r = rect(x); if (r) piso = Math.min(piso, r.top); }
      }
      const fr = rect($('anuncio')) || rect($('fraseCaja').querySelector('.relato'));
      px('--piso', A.bottom - piso); px('--sobre', A.bottom - Math.min(piso, fr ? fr.top : piso));
      const des = rect($('desafio'));
      px('--des-alto', des ? des.bottom - A.top : 0);
      const p = rect(panel), c = rect(cab), preg = rect($('preguntasCaja')), sal = rect($('docSalir')) || rect($('verUI'));
      const hojas = [hoja && hoja.el, $('ficha'), $('desLista')].map(rect).filter(Boolean), deAtomos = rect(atomos.el);
      for (const e of [panel, hoja && hoja.el, $('ficha'), $('preguntasCaja'), atomos.el]) if (e && e.classList.contains('alta') && !rect(e)) e.classList.remove('alta'); // cada hoja vuelve a abrirse baja
      const finIzq = cel ? 0 : (p || c || rect(riel) || { right: A.left }).right - A.left;
      px('--panel-fin', p && !cel ? p.bottom - A.top : 8);
      // la frase y lo que va sobre la barra se centran entre los recuadros que llegan hasta ahí abajo
      const X0 = inferior.getBoundingClientRect().left, bajo = (r) => r && r.bottom > piso - 70 && r.top < piso && r.width < A.width * 0.7, fig = VERTICAL.matches ? null : rect($('btnFigura'));
      px('--fr-izq', Math.max(0, ...[p, preg].filter(bajo).map((r) => r.right - X0)));
      px('--fr-der', Math.max(0, ...[...hojas, deAtomos, fig].filter(bajo).map((r) => A.right - r.left)));
      // arriba al centro: entre el título y la hoja; en el celular, en la fila de arriba si cabe y, si no, debajo
      const alta = hojas.filter((r) => r.top < A.top + 90 && r.left > A.left + A.width * 0.4).map((r) => A.right - r.left);
      const der = Math.max(sal ? A.right - sal.left : 0, ...alta) + 12;
      if (cel) {
        const vc = rect(ctl), a = (c ? c.right - A.left : 0) + 8, b = vc ? A.right - vc.left + 8 : der;
        // un selector que ya se partió en dos renglones no cabe, aunque así mida poco de ancho: tapaba el botón de cerrar «Leer»
        const partido = (e) => e.matches('.seg') && e.children.length > 1 && e.offsetHeight > 1.7 * e.firstElementChild.offsetHeight;
        const ancho = Math.max(0, ...[...app.centro.children].filter((e) => rect(e)).map((e) => (partido(e) ? Infinity : e.scrollWidth)));
        const cabe = ACOSTADO.matches && !alta.length && ancho <= A.width - a - b;
        raiz.classList.toggle('centro-abajo', !cabe && !!(c || sal));
        px('--centro-izq', cabe ? a : ACOSTADO.matches && p ? p.right - A.left + 8 : 8); px('--centro-der', cabe ? b : ACOSTADO.matches ? der : 8);
      } else { raiz.classList.remove('centro-abajo'); px('--centro-izq', finIzq + 12); px('--centro-der', der); }
      // ventana chica con «Leer» y la hoja de la derecha abiertas: los medidores no caben uno al lado del otro y van en renglones
      raiz.classList.toggle('centro-angosto', !cel && A.width - finIzq - 12 - der < 530);
      // tableros: bajo los selectores de arriba (o el título, si va suelto) y al lado de los recuadros
      const ce = [...app.centro.children].map(rect).filter(Boolean), suelto = !cel && p && p.height < 70;
      px('--tb-izq', cel ? (ACOSTADO.matches && p ? p.right - A.left : 0) : suelto ? (rect($('panelPestana')) || rect(riel) || { right: A.left }).right - A.left : finIzq);
      px('--tb-der', Math.max(0, ...hojas.filter((r) => r.left > A.left + A.width * 0.4).map((r) => A.right - r.left)));
      px('--tb-top', Math.max(0, ...ce.map((r) => r.bottom - A.top), suelto ? p.bottom - A.top : 0, cel && c ? c.bottom - A.top : 0, ...[sal, rect($('docTitulo')), rect($('docPregunta'))].map((r) => (r ? r.bottom - A.top : 0))));
      raiz.classList.toggle('hoja-abierta', !!(p || preg || hojas.length || deAtomos));
      // la ficha del Laboratorio va encima sin mover nada: lo de arriba y la frase siguen en su lugar
      raiz.classList.toggle('ficha-quieta', !!(app.ficha && app.ficha.quieta && rect($('ficha')) && (!cel || (!p && !preg))));
      if (app.alAcomodar) app.alAcomodar(); // el gráfico en vivo vuelve a medir su alto
    },
    // al entrar a una sección o cambiar de pantalla: cada botón en su lugar y el panel del tamaño que corresponde
    entrada() { repartir(); atomos.acomodar(); pintarResumen(); ancho.leer(); poner(deEntrada()); marco.medir(); if (app.alCambiarPantalla) app.alCambiarPantalla(); },
  };
  app.medirMarco = marco.medir;
  app.entradaMarco = marco.entrada;
  let p = 0;
  const ojoTam = new ResizeObserver(() => { if (!p && !app.anchoEnMarcha) p = requestAnimationFrame(() => { p = 0; marco.medir(); }); });
  for (const e of [panel, cab, inferior, app.centro, ctl, $('desafio'), $('ficha'), $('verUI'), $('preguntasCaja'), $('anuncio')]) ojoTam.observe(e);
  for (const m of [VERTICAL, ACOSTADO, SALA]) m.addEventListener('change', () => { cerrarVentanitas(); app.anuncio.cerrarPreguntas(); marco.entrada(); if (compacto()) app.abrirHoja(false); app.zonaCambio(); });
  iniciarManijas(app);
  cuidarTeclado(app);
  pintarPanel();
  repartir();
  return marco;
}

// Celular vertical: las hojas suben desde abajo y parten bajas. Su cabecera se desliza: hacia arriba la hoja crece para leer más;
// hacia abajo se achica o se cierra (hace lo mismo que su ×). Un toque en la manija también la agranda o la achica
const HOJAS = '#panel, .panel-der, #graficoVivo, #ficha, #preguntasCaja, #hojaAtomos';
function iniciarManijas(app) {
  let el = null, y0 = 0, id = null, d = 0;
  const alta = (hoja, si) => { app.retenerVista(() => hoja.classList.toggle('alta', si)); };
  const soltar = (e) => {
    if (!el || e.pointerId !== id) return;
    const hoja = el, bien = e.type === 'pointerup';
    el = null; hoja.style.transform = ''; hoja.style.transition = '';
    if (!bien) return;
    const era = hoja.classList.contains('alta'), crece = hoja.scrollHeight > hoja.clientHeight + 2 || [...hoja.children].some((x) => x.scrollHeight > x.clientHeight + 2 && getComputedStyle(x).overflowY === 'auto');
    if (Math.abs(d) < 8) { if (era || crece) alta(hoja, !era); return; }
    const que = alSoltarHoja(d, era);
    if (que === 'cierra') hoja.querySelector('.hoja-x').click(); else if (que === 'baja') alta(hoja, false); else if (que === 'alta' && crece) alta(hoja, true);
  };
  app.raiz.addEventListener('pointerdown', (e) => {
    const c = VERTICAL.matches && e.isPrimary && e.target.closest(HOJAS);
    if (!c || e.clientY - c.getBoundingClientRect().top > 48 || e.target.closest('button, input, select, a')) return;
    el = c; y0 = e.clientY; id = e.pointerId; d = 0; c.style.transition = 'none';
  });
  window.addEventListener('pointermove', (e) => { if (el && e.pointerId === id) { d = e.clientY - y0; el.style.transform = `translateY(${Math.max(-6, d)}px)`; } });
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  window.addEventListener('touchmove', (e) => { if (el && e.cancelable) e.preventDefault(); }, { passive: false, capture: true }); // con la cabecera en la mano no se desliza el texto
}

// El teclado del teléfono tapa la parte de abajo sin avisarle a la página: las hojas suben sobre él, y al cerrarse la página vuelve a su
// lugar (en el iPhone quedaba corrida hacia arriba)
function cuidarTeclado(app) {
  const v = window.visualViewport;
  if (!v) return;
  const medir = () => {
    const tapa = app.compacto() && v.scale < 1.05 ? Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop)) : 0;
    app.raiz.style.setProperty('--teclado', `${tapa > 90 ? tapa : 0}px`);
    if (!tapa && (window.scrollY || document.documentElement.scrollTop)) window.scrollTo(0, 0);
  };
  v.addEventListener('resize', medir); v.addEventListener('scroll', medir);
}
