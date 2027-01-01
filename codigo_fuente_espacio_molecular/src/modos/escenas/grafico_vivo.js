// Gráfico en vivo en 2D: un recuadro HTML con un SVG, a la derecha de la escena. Como no está dentro del espacio 3D,
// no desaparece ni queda de lado al girar. Las curvas crecen con poner(t, valores); al pasar el mouse por encima se lee
// cualquier instante ya dibujado (y la sección puede mostrar ese instante en la escena).
import { h, cerrarHojaCon, COMPACTO, IC } from '../../ui.js';
import { tablaDeGrafico } from '../../cuaderno_calc.js';
import { repartir } from '../../rotulos_1d.js';
import { estiloLetrero } from '../../letreros_color.js';
import { TEMA3D } from '../../temas.js';

const NS = 'http://www.w3.org/2000/svg';
const M0 = { izq: 36, der: 10, arr: 27, aba: 40 }; // márgenes del área de dibujo, en píxeles
const DER_GRANDE = 104; // con el gráfico grande, a la derecha queda una columna para los rótulos (A, B, predicción y final)
const ALTO_ROTULO = 15;
const SEP = 20; // distancia mínima entre los rótulos de las puntas: los subíndices (N₂, H₂) no tocan el de abajo
const s = (tag, attrs = {}, padre) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (padre) padre.append(e);
  return e;
};
const attr = (e, a) => { for (const k in a) { const v = String(a[k]); if (e.getAttribute(k) !== v) e.setAttribute(k, v); } };
const dec = (x, d = 1) => x.toFixed(d).replace('.', ',');
const poco = (x) => dec(x, Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1);

// el color de una curva, aclarado u oscurecido sin cambiar de tono hasta que se lea sobre el fondo del gráfico en este tema
// (al cambiar de tema la sección se vuelve a armar, y con ella el gráfico)
const tono = (color) => {
  const raiz = document.documentElement, t = TEMA3D[raiz.dataset.tema || 'claro'], sup = getComputedStyle(raiz).getPropertyValue('--sup').trim();
  return estiloLetrero({ color }, { ...t, halo: sup, fondo: sup, minimo: 4.5 }).color;
};

/** Un dibujo SVG de la página como imagen suelta, para el cuaderno: los colores vienen de la hoja de estilos y se escriben en cada pieza,
 *  para que la copia se vea igual */
export function retratoSvg(lienzo, titulo, W, H) {
  const copia = lienzo.cloneNode(true), de = [lienzo, ...lienzo.querySelectorAll('*')], a = [copia, ...copia.querySelectorAll('*')];
  de.forEach((n, i) => {
    const cs = getComputedStyle(n);
    for (const p of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'font-size', 'font-weight', 'font-family', 'paint-order', 'display']) a[i].style.setProperty(p, cs.getPropertyValue(p));
  });
  copia.setAttribute('xmlns', NS); copia.setAttribute('width', W); copia.setAttribute('height', H);
  return { titulo, ancho: W, alto: H, url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}` };
}

/* series: [{ nombre, color }] · prediccion: { texto } · diferencia: sombrea entre las dos primeras curvas
   unidad y decimales: cómo se rotula cada valor (por omisión, °C con un decimal)
   alExplorar(x, valores) al pasar el mouse por un instante ya dibujado; alSalir() al sacarlo;
   puedeExplorar() → false mientras la escena está en marcha */
export function graficoVivo(app, { titulo, ejeX = '', ejeY = '°C', x = [0, 10], y = [0, 100], series, prediccion = null, diferencia = false, unidad = '°C', decimales = 1, alExplorar = null, alSalir = null, puedeExplorar = () => true, grande = false }) {
  // grande: el panel crece (420 px, 520 px desde 1600 px) y los rótulos del lado derecho se reparten en una columna sin pisarse
  const M = { ...M0, der: grande ? DER_GRANDE : M0.der };
  series = series.map((q) => ({ ...q, color: tono(q.color) }));
  let rx = [...x], ry = [...y];
  let hist = [];           // [{ t, v: [...] }] desde que partió
  let cursor = null;       // { t, v } que se está mostrando
  let mirando = null;      // instante bajo el mouse
  let final = null;        // línea punteada del resultado
  let ref = null;          // curva fija de comparación: [[t, v], …]
  let pred = prediccion ? { valor: ry[0] + (ry[1] - ry[0]) * 0.92, puesta: false, activa: true } : null;
  let W = 0, H = 0;

  const tit = h('h2', { class: 'gv-tit' }, titulo);
  const lienzo = s('svg', { class: 'gv-svg', role: 'img', 'aria-label': titulo });
  const dif = h('p', { class: 'gv-dif', hidden: true });
  const frase = h('p', { class: 'gv-frase', role: 'status', 'aria-live': 'polite', hidden: true });
  const cuerpo = h('div', { class: 'gv-cuerpo' }, lienzo, dif, frase);
  const el = h('aside', { id: 'graficoVivo', class: grande ? 'gv-grande' : '', 'aria-label': titulo }, h('div', { class: 'gv-cab' }, tit, cerrarHojaCon(app, 'gv-plg', 'el gráfico')), cuerpo);
  el.classList.toggle('oculto', COMPACTO.matches); // en el celular parte cerrado: se abre con su botón de abajo
  app.raiz.append(el);
  app.ponerHoja({ el, nombre: titulo, corto: 'Gráfico', icono: IC.grafico, alCambiar: () => dibujar() });

  /* ---------- piezas fijas del dibujo (solo cambian sus atributos) ---------- */
  const fondo = s('rect', { class: 'gv-fondo', rx: 8 }, lienzo);
  const rejilla = s('g', {}, lienzo);
  const sombra = s('path', { class: 'gv-sombra' }, lienzo);
  const cRef = s('path', { class: 'gv-curva gv-ref', 'stroke-dasharray': '6 5' }, lienzo);
  const curvas = series.map((q) => s('path', { class: 'gv-curva', stroke: q.color }, lienzo));
  const gFinal = s('g', { display: 'none' }, lienzo);
  const lFinal = s('line', { class: 'gv-final' }, gFinal), tFinal = s('text', { class: 'gv-rot gv-rot-final' }, gFinal);
  const gPred = s('g', { class: 'gv-pred', display: 'none' }, lienzo);
  const lPred = s('line', { class: 'gv-pred-l' }, gPred), tPred = s('text', { class: 'gv-rot gv-rot-pred' }, gPred);
  const toque = s('line', { class: 'gv-pred-toque' }, gPred);
  const asa = s('g', { class: 'gv-asa', tabindex: '0', role: 'slider', 'aria-label': prediccion ? prediccion.texto : '' }, gPred);
  s('circle', { r: 11 }, asa); s('path', { d: 'M-4 -2L0 -6L4 -2M-4 2L0 6L4 2' }, asa);
  const guia = s('line', { class: 'gv-guia', display: 'none' }, lienzo);
  const puntas = series.map((q) => ({ c: s('circle', { class: 'gv-punto', r: 4.5, fill: q.color }, lienzo), t: s('text', { class: 'gv-rot', fill: q.color }, lienzo) }));
  // líneas finas que unen un rótulo de la columna derecha con su punto cuando el rótulo tuvo que correrse
  const liderPuntas = series.map((q) => s('line', { class: 'gv-lider', style: `stroke: ${q.color}`, display: 'none' }, lienzo));
  const liderFinal = s('line', { class: 'gv-lider l-final', display: 'none' }, lienzo), liderPred = s('line', { class: 'gv-lider l-pred', display: 'none' }, lienzo);
  const tPredLado = s('text', { class: 'gv-rot gv-rot-pred', display: 'none' }, lienzo);
  const ejex = s('text', { class: 'gv-eje', 'text-anchor': 'middle' }, lienzo);
  const ejey = s('text', { class: 'gv-eje', 'text-anchor': 'start' }, lienzo);

  const px = (t) => M.izq + (t - rx[0]) / (rx[1] - rx[0]) * (W - M.izq - M.der);
  const py = (v) => H - M.aba - (Math.max(ry[0], Math.min(ry[1], v)) - ry[0]) / (ry[1] - ry[0]) * (H - M.aba - M.arr);
  const valorEnY = (Y) => ry[0] + (H - M.aba - Y) / (H - M.aba - M.arr) * (ry[1] - ry[0]);
  const tEnX = (X) => rx[0] + (X - M.izq) / (W - M.izq - M.der) * (rx[1] - rx[0]);

  function marco() {
    attr(lienzo, { viewBox: `0 0 ${W} ${H}`, height: H });
    attr(fondo, { x: 0.5, y: 0.5, width: W - 1, height: H - 1 });
    rejilla.textContent = '';
    for (let i = 0; i <= 5; i++) {
      const vy = ry[0] + (ry[1] - ry[0]) * i / 5, vx = rx[0] + (rx[1] - rx[0]) * i / 5;
      s('line', { class: 'gv-raya', x1: M.izq, x2: W - M.der, y1: py(vy), y2: py(vy) }, rejilla);
      s('text', { class: 'gv-num', x: M.izq - 5, y: py(vy) + 4, 'text-anchor': 'end' }, rejilla).textContent = poco(vy);
      s('text', { class: 'gv-num', x: px(vx), y: H - M.aba + 15, 'text-anchor': i === 5 ? 'end' : 'middle' }, rejilla).textContent = poco(vx);
    }
    s('path', { class: 'gv-marco', d: `M${M.izq} ${M.arr}V${H - M.aba}H${W - M.der}` }, rejilla);
    attr(ejex, { x: (M.izq + W - M.der) / 2, y: H - 6 }); ejex.textContent = ejeX;
    attr(ejey, { x: 7, y: 14 }); ejey.textContent = ejeY;
  }

  // valores de las curvas en un instante ya dibujado (entre dos puntos, en línea recta)
  function en(t) {
    if (!hist.length) return null;
    let i = hist.findIndex((p) => p.t >= t);
    if (i < 0) return hist[hist.length - 1].v;
    if (i === 0) return hist[0].v;
    const a = hist[i - 1], b = hist[i], k = (t - a.t) / Math.max(1e-9, b.t - a.t);
    return a.v.map((v, j) => v + (b.v[j] - v) * k);
  }

  // Alto del dibujo: 0,7 del ancho, o menos si así el recuadro cabe entero (su alto máximo lo pone la hoja de estilos).
  // Nunca baja de 120: con menos no se lee.
  function altoLibre(ancho) {
    const ideal = Math.round(ancho * 0.7), tope = parseFloat(getComputedStyle(el).maxHeight);
    if (!H || !(tope > 0)) return ideal;
    const resto = el.scrollHeight - lienzo.clientHeight; // título, vasos y frases
    return Math.max(120, Math.min(ideal, Math.floor(tope - resto - 2)));
  }

  function dibujar() {
    const ancho = Math.round(lienzo.clientWidth || (el.clientWidth ? el.clientWidth - 22 : 0));
    if (!ancho || el.classList.contains('oculto')) return;
    const alto = altoLibre(ancho);
    if (ancho !== W || alto !== H) { W = ancho; H = alto; marco(); }
    const linea = (j) => hist.map((p, i) => `${i ? 'L' : 'M'}${px(p.t).toFixed(1)} ${py(p.v[j]).toFixed(1)}`).join('');
    curvas.forEach((c, j) => attr(c, { d: hist.length > 1 ? linea(j) : '' }));
    attr(cRef, { d: ref ? ref.map(([t, v], i) => `${i ? 'L' : 'M'}${px(t).toFixed(1)} ${py(v).toFixed(1)}`).join('') : '' });
    attr(sombra, { d: diferencia && hist.length > 1 ? `${linea(0)}${hist.slice().reverse().map((p) => `L${px(p.t).toFixed(1)} ${py(p.v[1]).toFixed(1)}`).join('')}Z` : '' });

    // puntas: el punto y su valor en el instante que se muestra
    const t = mirando != null ? mirando : cursor ? cursor.t : null;
    const v = mirando != null ? en(mirando) : cursor ? cursor.v : null;
    attr(guia, { display: mirando != null ? '' : 'none' });
    if (mirando != null) attr(guia, { x1: px(mirando), x2: px(mirando), y1: M.arr, y2: H - M.aba });
    puntas.forEach((p) => { attr(p.c, { display: v ? '' : 'none' }); attr(p.t, { display: v ? '' : 'none' }); });
    // columna de rótulos de la derecha (solo con el gráfico grande): A, B, la predicción y el final, repartidos sin pisarse
    const colX = W - M.der + 8;
    const predLado = grande && !!pred && pred.puesta && (pred.activa || pred.puesta);
    let lado = null;
    if (grande) {
      const items = [];
      if (v) v.forEach((val, j) => items.push({ id: 'p' + j, y: py(val) + 4 }));
      if (final != null) items.push({ id: 'f', y: py(final) + 4 });
      if (predLado) items.push({ id: 'q', y: py(pred.valor) + 4 });
      lado = {}; repartir(items, ALTO_ROTULO + 4, M.arr + 10, H - M.aba - 2).forEach((r) => { lado[r.id] = r; });
    }
    const unir = (l, x1, y1, r) => { if (r && r.movido) attr(l, { x1, y1, x2: colX - 3, y2: r.y - 4, display: '' }); else attr(l, { display: 'none' }); };
    if (v) {
      const X = px(t), izquierda = X > W * 0.55;
      // los rótulos se ordenan de arriba abajo y se separan para que no se encimen
      const orden = v.map((val, j) => ({ j, val, y: py(val) - 6 })).sort((a, b) => a.y - b.y);
      orden.forEach((o, i) => { if (i) o.y = Math.max(o.y, orden[i - 1].y + SEP); else o.y = Math.max(o.y, M.arr + 10); });
      const sobra = orden.length ? orden[orden.length - 1].y - (H - M.aba - 4) : 0;
      if (sobra > 0) for (let i = orden.length - 1; i >= 0; i--) orden[i].y = Math.min(orden[i].y, H - M.aba - 4 - (orden.length - 1 - i) * SEP);
      orden.forEach(({ j, val, y }) => {
        attr(puntas[j].c, { cx: X, cy: py(val) });
        if (grande) { attr(puntas[j].t, { x: colX, y: lado['p' + j].y, 'text-anchor': 'start' }); unir(liderPuntas[j], X, py(val), lado['p' + j]); }
        else attr(puntas[j].t, { x: izquierda ? X - 9 : X + 9, y, 'text-anchor': izquierda ? 'end' : 'start' });
        const txt = `${series[j].nombre} ${dec(val, decimales)} ${unidad}`.trim();
        if (puntas[j].t.textContent !== txt) puntas[j].t.textContent = txt;
      });
      if (diferencia) { const txt = `Diferencia: ${dec(Math.abs(v[0] - v[1]))} °C`; if (dif.textContent !== txt) dif.textContent = txt; }
    }
    if (!v) liderPuntas.forEach((l) => attr(l, { display: 'none' }));
    dif.hidden = !diferencia || !v;

    attr(gFinal, { display: final == null ? 'none' : '' });
    if (final != null) {
      attr(lFinal, { x1: M.izq, x2: W - M.der, y1: py(final), y2: py(final) });
      // si una curva parte apenas por encima de la línea, el rótulo va debajo para no taparla
      const roza = !!hist[0] && hist[0].v.some((a) => a > final && py(final) - py(a) < 28);
      const predAbajo = !!pred && pred.puesta && pred.valor < final;
      if (grande) { attr(tFinal, { x: colX, y: lado.f.y, 'text-anchor': 'start' }); unir(liderFinal, W - M.der, py(final), lado.f); }
      else attr(tFinal, { x: M.izq + 5, y: roza && !predAbajo ? py(final) + 15 : py(final) - 6 });
      tFinal.textContent = grande ? `Final ${dec(final)} °C` : `Equilibrio: ${dec(final)} °C`;
    } else attr(liderFinal, { display: 'none' });

    const ver = !!pred && (pred.activa || pred.puesta);
    attr(gPred, { display: ver ? '' : 'none', class: `gv-pred${pred && pred.activa ? ' activa' : ''}` });
    if (ver) {
      const Y = py(pred.valor), cerca = final != null && Math.abs(Y - py(final)) < 24;
      attr(lPred, { x1: M.izq, x2: W - M.der, y1: Y, y2: Y });
      attr(toque, { x1: M.izq, x2: W - M.der, y1: Y, y2: Y });
      attr(asa, { transform: `translate(${W - M.der - 14} ${Y})`, 'aria-valuenow': Math.round(pred.valor), 'aria-valuemin': ry[0], 'aria-valuemax': ry[1], display: pred.activa ? '' : 'none' });
      // con la línea final encima, el rótulo de la predicción pasa debajo
      const abajo = Y < M.arr + 18 || (cerca && pred.valor < final);
      if (predLado) {
        // con el gráfico grande, la predicción ya puesta va en la columna de la derecha (con su línea fina si se corrió)
        attr(tPred, { display: 'none' });
        attr(tPredLado, { display: '', x: colX, y: lado.q.y, 'text-anchor': 'start' }); unir(liderPred, W - M.der, Y, lado.q);
        const txt = `Usted ${Math.round(pred.valor)} °C`; if (tPredLado.textContent !== txt) tPredLado.textContent = txt;
      } else {
        attr(tPredLado, { display: 'none' }); attr(liderPred, { display: 'none' });
        attr(tPred, { display: '', x: grande ? M.izq + (W - M.izq - M.der) / 2 : W * 0.44, y: abajo ? Y + 17 : Y - 6, 'text-anchor': 'middle' });
        const txt = pred.puesta ? `Su predicción: ${Math.round(pred.valor)} °C` : W - M.izq - M.der < 170 ? '⇕ Su predicción' : '⇕ Arrastre: su predicción';
        if (tPred.textContent !== txt) tPred.textContent = txt;
      }
    } else { attr(tPredLado, { display: 'none' }); attr(liderPred, { display: 'none' }); }
  }

  /* ---------- mouse y teclado ---------- */
  const punto = (e) => { const r = lienzo.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const predecir = (v) => { pred.valor = Math.max(ry[0], Math.min(ry[1], Math.round(v))); pred.puesta = true; dibujar(); };
  let arrastrando = false;
  gPred.addEventListener('pointerdown', (e) => {
    if (!pred || !pred.activa) return;
    arrastrando = true; lienzo.setPointerCapture(e.pointerId); e.preventDefault(); predecir(valorEnY(punto(e)[1]));
  });
  asa.addEventListener('keydown', (e) => {
    if (!pred.activa || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault(); e.stopPropagation();
    predecir(pred.valor + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1));
  });
  function explorar(e) {
    if (hist.length < 2 || !puedeExplorar()) return;
    const [X, Y] = punto(e);
    if (X < M.izq - 8 || Y > H - M.aba + 18) return;
    mirando = Math.max(hist[0].t, Math.min(hist[hist.length - 1].t, tEnX(X)));
    if (alExplorar) alExplorar(mirando, en(mirando));
    dibujar();
  }
  function dejar() {
    if (mirando == null) return;
    mirando = null;
    if (alSalir) alSalir();
    dibujar();
  }
  lienzo.addEventListener('pointerdown', (e) => { if (!arrastrando) explorar(e); });
  lienzo.addEventListener('pointermove', (e) => { if (arrastrando) predecir(valorEnY(punto(e)[1])); else explorar(e); });
  const soltar = () => { arrastrando = false; };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('pointerleave', dejar);

  const ojo = new ResizeObserver(() => dibujar());
  app.alAcomodar = dibujar;
  ojo.observe(el); ojo.observe(app.barra); ojo.observe(app.raiz);
  dibujar();

  // el cuaderno puede llevarse los datos y el dibujo de este gráfico (si está cerrado, se abre un instante)
  const fuente = {
    el, titulo,
    tabla: () => (hist.length > 1 ? tablaDeGrafico({ titulo, ejeX, unidad, decimales, series, hist }) : null),
    dibujo() {
      if (hist.length < 2) return null;
      const cerrado = el.classList.contains('oculto');
      if (cerrado) el.classList.remove('oculto');
      dibujar();
      const r = retratoSvg(lienzo, titulo, W, H);
      if (cerrado) el.classList.add('oculto');
      return r;
    },
  };
  (app.fuentes || (app.fuentes = new Set())).add(fuente);

  return {
    el,
    // un dibujo chico sobre el gráfico (los vasos de Temperatura de equilibrio)
    encima(nodo) { cuerpo.prepend(nodo); },
    /* agrega el instante t (o, si ya estaba dibujado, solo lleva el cursor ahí) */
    poner(t, v) {
      const n = hist.length;
      if (!n || t > hist[n - 1].t + 1e-9) {
        // un punto cada tanto basta: el último se va corriendo hasta completar el paso
        if (n > 1 && hist[n - 1].t - hist[n - 2].t < (rx[1] - rx[0]) / 240) hist[n - 1] = { t, v: [...v] };
        else hist.push({ t, v: [...v] });
      }
      if (cursor && cursor.t === t && cursor.v.every((a, i) => a === v[i])) return;
      cursor = { t, v: [...v] };
      dibujar();
    },
    limpiar() { hist = []; cursor = null; mirando = null; final = null; if (pred) pred.activa = true; dibujar(); },
    fijarRango(nx, ny = ry) {
      if (nx[0] === rx[0] && nx[1] === rx[1] && ny[0] === ry[0] && ny[1] === ry[1]) return;
      rx = [...nx]; ry = [...ny]; W = 0; dibujar();
    },
    marcaFinal(v) { if (v === final) return; final = v; dibujar(); },
    referencia(puntos) { ref = puntos && puntos.length > 1 ? puntos : null; dibujar(); },
    // antes de partir la línea se puede mover; después queda quieta (si la movieron) para comparar
    predecir(activa) { if (pred && pred.activa !== activa) { pred.activa = activa; arrastrando = false; dibujar(); } },
    prediccion: () => (pred && pred.puesta ? pred.valor : null),
    frase(t) { frase.hidden = !t; if (frase.textContent !== t) frase.textContent = t; },
    quitar() { ojo.disconnect(); if (app.alAcomodar === dibujar) app.alAcomodar = null; app.fuentes.delete(fuente); app.quitarHoja(el); el.remove(); },
  };
}
