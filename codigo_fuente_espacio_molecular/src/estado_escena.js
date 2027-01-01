// Cómo está la escena ahora mismo y cómo volver a dejarla así (1.5.0, bloque E). El formato del enlace está en estado_calc.js.
// Se guardan los mismos controles que toca la persona, estén en la barra, en «Capas» o en «Leer», y solo los que cambió o tocó desde que entró: así
// el enlace es corto. En el Laboratorio va además lo que hay armado (app.ganchos.armado, de modos/libre.js). Lo que se escribe en una casilla no se guarda nunca, ni el nombre, el avance o los ajustes de quien comparte.
import * as THREE from 'three';
import { textoControl, encendido, disponible } from './ui.js';
import { atrReal, textoReal } from './tapar_dom.js';
import { huella, escribirEnlace, leerEnlace, lejosEn } from './estado_calc.js';
import { NIVELES } from './letreros.js';

const FUERA = '#arribaIzq, #menu, #secciones, #portada, #pie, #docFranja, #docTitulo, .doc-ui, .itr-ui, .dlg, .ayuda, .preguntas-caja, .preg, .hoja-x, .an-x, .cr-rejilla, .reproductor, #btnFigura, .desafio, #desafio, #desLista, [data-personal]';
const CON_ESTADO = 'button[aria-pressed], button[aria-selected], button[aria-checked], button[role="switch"], input[type="checkbox"]';
const GRUPO = '.seg, [role="tablist"], [role="radiogroup"], .chips'; // aquí se enciende uno y se apagan los demás
const cuadro = () => new Promise((ok) => { let ya = false; const si = () => { if (!ya) { ya = true; ok(); } }; requestAnimationFrame(si); setTimeout(si, 60); }); // con la ventana tapada no hay cuadros

export function iniciarEstado(app, MODOS) {
  let base = null, prestado = null, traido = null, turno = 0;
  const tocados = new Set(); // lo que la persona tocó en esta sección, en orden: se guarda aunque haya vuelto a como partió (elegir un ejemplo pudo cambiarlo)
  const rep = () => { const r = app.raiz.querySelector('#barra .reproductor, .reproductor'); return r && r.isConnected && typeof r.fijar === 'function' ? r : null; };
  // data-clave: para el botón que cambia de texto al apretarlo («Mostrar nombres» → «Ocultar nombres»)
  const nombreDe = (el) => el.dataset.clave || (el.matches('button') ? textoControl(el) : (atrReal(el, 'aria-label') || (el.closest('label') ? textoReal(el.closest('label')) : '')));

  // todos los controles con estado, cada uno con la huella de su nombre (si hay dos iguales, el segundo lleva su número)
  function controles() {
    const l = [], van = new Map();
    for (const el of app.raiz.querySelectorAll(`${CON_ESTADO}, input[type="range"], select`)) {
      if (el.closest(FUERA)) continue;
      const que = el.matches('select') ? 'l' : el.type === 'range' ? 'p' : 'b', n = `${que}:${nombreDe(el)}`, k = (van.get(n) || 0) + 1;
      van.set(n, k);
      l.push({ el, que, k: huella(k > 1 ? `${n}#${k}` : n) });
    }
    return l;
  }
  const valorDe = (c) => (c.que === 'b' ? encendido(c.el) : c.que === 'l' ? c.el.selectedIndex : +c.el.value);
  const fraccion = (el) => { const a = +el.min || 0, b = el.max === '' ? 100 : +el.max; return b > a ? (+el.value - a) / (b - a) : 0; };
  const ejemploDe = () => { const c = app.carrusel; return c && c.isConnected && c.items && c.valor() != null ? huella(String(c.valor())) : null; };
  const fotoBase = () => { base = { modo: `${app.modoId}/${app.subId || ''}`, v: new Map(controles().map((c) => [c.k, valorDe(c)])), ejemplo: ejemploDe(), sola: !!(rep() && rep().estado().andando) }; }; // sola: la animación parte sin que nadie la apriete

  // casa: a qué distancia encuadraría la app lo que hay (en el Laboratorio depende de lo armado y no de la sección: la cámara va siempre)
  function camara(casa = 0) {
    const v = app.vista;
    if (!(v.movida || (casa && v.casa)) || !v.lejos) return null;
    const mira = app.controls.target, d = app.camera.position.clone().sub(mira), e = new THREE.Spherical().setFromVector3(d);
    return { mira: mira.toArray(), giro: e.theta, alto: e.phi, lejos: e.radius, razon: e.radius / (casa || v.lejos), forma: v.w / v.h };
  }
  // data-viaja (1.7.0): el botón de la vista con que ahora parte una sección que antes partía en otra. Va en todo enlace nuevo que diga algo más: así uno
  // antiguo se reconoce porque no lo trae, y abre donde abría
  const deViaje = (l) => l.find((c) => c.el.dataset.viaja !== undefined), lleno = (e) => (e.controles || []).length > 0 || Object.keys(e).some((k) => k !== 'controles');
  /** Lo que cambió desde que se entró a la sección */
  function leer() {
    const e = { controles: [] };
    if (!base || base.modo !== `${app.modoId}/${app.subId || ''}`) return e;
    const l = controles(), orden = [...tocados], lab = app.ganchos.armado, armado = lab && lab.leer();
    for (const c of l.sort((a, b) => orden.indexOf(a.k) - orden.indexOf(b.k))) {
      if (armado && c.el.closest('[data-armado]')) continue; // lo que se ve de esto ya va con lo armado; la herramienta en la mano y la pestaña abierta no viajan
      const ahora = valorDe(c), antes = base.v.get(c.k);
      if (!tocados.has(c.k) && (antes === undefined || ahora === antes)) continue;
      if (c.que === 'p') e.controles.push(['p', c.k, fraccion(c.el)]);
      else if (c.que === 'l') { const o = c.el.options[c.el.selectedIndex]; if (o) e.controles.push(['l', c.k, huella(o.value)]); } else {
        // en un grupo basta con decir cuál quedó encendido
        const g = !ahora && c.el.closest(GRUPO); if (g && l.some((o) => o.que === 'b' && o.el !== c.el && g.contains(o.el) && encendido(o.el))) continue;
        e.controles.push(['b', c.k, ahora]);
      }
    }
    const ej = ejemploDe(), r = rep(), t = r && r.estado();
    if (ej !== null && ej !== base.ejemplo) e.ejemplo = ej;
    if (t && t.t > 0.005 && !(t.andando && base.sola)) e.paso = { n: t.paso, t: t.t };
    if (app.letreros.nivel !== 'todos') e.letreros = app.letreros.nivel;
    if (app.interrogar.activo) e.sinNombres = app.interrogar.estado().que;
    if (armado) e.armado = armado;
    const c = camara(armado ? lab.lejos() : 0); if (c) e.camara = c;
    const v = deViaje(l); if (v && encendido(v.el) && lleno(e) && !e.controles.some(([, k]) => k === v.k)) e.controles.unshift(['b', v.k, true]);
    return e;
  }

  async function aplicar(e) {
    const yo = ++turno, sigue = () => yo === turno, lienzo = app.renderer.domElement, suelta = () => { if (sigue()) turno++; }; // si la persona ya mueve la vista, manda ella
    for (const q of ['pointerdown', 'wheel']) lienzo.addEventListener(q, suelta, { passive: true });
    app.anuncio.callar(true);
    try {
      if (e.armado && app.ganchos.armado) app.ganchos.armado.poner(e.armado); // de inmediato: que no se alcance a ver lo que había antes
      await cuadro(); await cuadro();
      if (!sigue()) return;
      if (!base) fotoBase();
      if (app.ganchos.alAbrirEnlace && lleno(e)) { const v = deViaje(controles()); app.ganchos.alAbrirEnlace(!!v && (e.controles || []).some(([, k]) => k === v.k)); await cuadro(); }
      if (e.ejemplo !== undefined && app.carrusel && app.carrusel.items) { const it = app.carrusel.items.find((x) => huella(String(x.id)) === e.ejemplo); if (it && String(it.id) !== String(app.carrusel.valor())) { app.carrusel.elegir(it.id); await cuadro(); await cuadro(); } }
      // dos vueltas: hay controles que recién aparecen, o que cambian, al encender otro
      for (let vuelta = 0; vuelta < 2; vuelta++) for (const [que, k, v] of e.controles || []) {
        if (!sigue()) return;
        const c = controles().find((x) => x.k === k && x.que === que);
        if (!c || !disponible(c.el)) continue;
        tocados.delete(k); tocados.add(k);
        if (que === 'b') { if (encendido(c.el) === v) continue; c.el.click(); } else if (que === 'l') {
          const i = [...c.el.options].findIndex((o) => huella(o.value) === v); if (i < 0 || i === c.el.selectedIndex) continue;
          c.el.selectedIndex = i; c.el.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          const a = +c.el.min || 0, b = c.el.max === '' ? 100 : +c.el.max, paso = c.el.step === 'any' ? 0 : +c.el.step || 1, x = a + v * (b - a), w = paso ? a + Math.round((x - a) / paso) * paso : x;
          if (Math.abs(+c.el.value - w) < 1e-9) continue;
          c.el.value = String(+w.toFixed(6)); for (const q of ['input', 'change']) c.el.dispatchEvent(new Event(q, { bubbles: true }));
        }
        await cuadro();
      }
      const r = rep(); if (e.paso && r) {
        // el instante va en centésimas: si justo ahí cambia el paso, se queda del lado que era
        for (const d of [0, 0.006, -0.006]) { r.fijar(e.paso.t + d); if (r.estado().paso === e.paso.n) break; }
        await cuadro();
      }
      // los letreros de quien comparte se prestan mientras dure esta sección: no cambian lo que eligió quien abre
      if (NIVELES.some(([n]) => n === e.letreros) && e.letreros !== app.letreros.nivel) { if (prestado === null) prestado = app.letreros.nivel; traido = e.letreros; app.ponerLetreros(e.letreros, { guardar: false }); }
      if (e.sinNombres) { app.interrogar.poner(true); app.interrogar.tapar(e.sinNombres); }
      // la cámara al final, cuando la app terminó de encuadrar en esta pantalla. Hay escenas que encuadran de nuevo un momento después: se mira otra vez
      const v = app.vista, q = e.camara, t = app.controls, tope = performance.now() + 6000;
      for (let vez = 0; q && vez < 3; vez++) {
        while (sigue() && performance.now() < tope && (app.viajando || !v.casa)) await cuadro();
        if (!sigue() || !v.casa) return;
        const lejos = THREE.MathUtils.clamp(lejosEn(q, { forma: v.w / v.h, casa: v.lejos }), t.minDistance, t.maxDistance), alto = THREE.MathUtils.clamp(q.alto, Math.max(0.02, t.minPolarAngle), Math.min(Math.PI - 0.02, t.maxPolarAngle));
        t.target.set(...q.mira); app.camera.position.setFromSpherical(new THREE.Spherical(lejos, alto, q.giro)).add(t.target);
        v.movida = true;
        const hasta = performance.now() + 400; while (sigue() && performance.now() < hasta && v.movida && !app.viajando) await cuadro();
        if (v.movida && !app.viajando) break;
      }
    } finally { for (const q of ['pointerdown', 'wheel']) lienzo.removeEventListener(q, suelta); app.anuncio.callar(false); app.despertar(); }
  }

  const partir = (s) => { const def = MODOS.find((m) => s === m.id || s.startsWith(`${m.id}-`)); return def ? { def, sub: s.length > def.id.length ? s.slice(def.id.length + 1) : null } : null; };
  const existe = (s) => { const p = partir(s); return !!p && (p.sub === null || !!(p.def.subs && p.def.subs.some((x) => x.id === p.sub))); };
  (app.alEntrar = app.alEntrar || []).push(() => {
    turno++; // si venía aplicándose un enlace, la persona ya se fue a otra parte
    if (prestado !== null) { const v = prestado; prestado = null; if (app.letreros.nivel === traido) app.ponerLetreros(v, { guardar: false }); }
    base = null; tocados.clear(); const yo = turno; cuadro().then(cuadro).then(() => { if (yo === turno || !base) fotoBase(); });
  });
  const toca = (ev) => {
    const el = base && ev.target.closest && ev.target.closest(ev.type === 'click' ? CON_ESTADO : 'input[type="range"], select');
    const c = el && !el.closest(FUERA) && controles().find((x) => x.el === el);
    if (c) { tocados.delete(c.k); tocados.add(c.k); }
  };
  app.raiz.addEventListener('click', toca, true); app.raiz.addEventListener('change', toca, true);
  app.estado = {
    leer,
    controles: () => controles().map((c) => ({ el: c.el, que: c.que, k: c.k, nombre: nombreDe(c.el) })),
    /** Lo que va después del «#»: con todo, o solo la sección */
    enlace: ({ entero = true } = {}) => { const s = `${app.modoId}${app.subId ? `-${app.subId}` : ''}`; return entero ? escribirEnlace(s, leer()) : s; },
    leerEnlace: (t) => leerEnlace(t, existe),
    /** Abre un enlace (o lo que haya pegado la persona). false: no es de esta app */
    async abrir(texto) {
      const r = leerEnlace(texto, existe);
      if (!r) return false;
      const { def, sub } = partir(r.seccion);
      app.irModo(def.id, sub);
      await aplicar(r.estado);
      return { ...r, prestado: !!(r.estado.armado && app.ganchos.armado && app.ganchos.armado.prestado()) };
    },
    aplicar,
  };
  return app.estado;
}
