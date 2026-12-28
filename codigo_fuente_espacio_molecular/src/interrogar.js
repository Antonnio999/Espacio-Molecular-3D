// «Interrogar al curso» o «Practicar sin nombres» (1.5.0, tecla I): los textos de la escena se cambian por fichas numeradas en el mismo lugar, y
// en la explicación las palabras que darían la respuesta quedan bajo una banda. Se muestran de a una (tocándola, con Av Pág o con Espacio) o todas
// de golpe. Las reglas están en interrogar_calc.js y lo que se tapa en la página, en tapar_dom.js.
// Las fichas son botones de la página puestos sobre el 3D: se llega a ellas con Tab, miden lo mismo a cualquier distancia y no usan memoria de
// video. Los letreros de verdad siguen en su lugar, solo que la cámara no los dibuja. Apagado no cuesta nada. La cámara no se mueve.
import * as THREE from 'three';
import { h, IC, segmentado, ventanita, cerrarVentanitas, escribiendo, hayDialogo } from './ui.js';
import { crearFichas, seTapa, resto, pista, sugerido, prepararSecretos, conocidos, QUE, BANDA } from './interrogar_calc.js';
import { crearTapado, textoReal } from './tapar_dom.js';
import { elegirHueco } from './letreros_calc.js';

const FUERA = '.itr-ui, .dlg, #menu, #secciones, #arribaIzq, #vistaCtl, #portada, #pie, #docMasCaja, #docParadas, #docSalir, #docNegro, #carga, #verUI, #btnFigura, #filtroVista, .limites-modelo, .nom-seguridad, [data-tipo="alerta"], script, style, textarea';
const CONTROL = 'button, label, output, .dock, .dk-v, .desl, [data-itr-control]';
const LUGARES = [[0, 0], [0, -1.1], [0, 1.1], [1.1, 0], [-1.1, 0], [1.1, -1.1], [-1.1, -1.1], [1.1, 1.1], [-1.1, 1.1], [0, -2.2], [0, 2.2], [2.2, 0], [-2.2, 0]];
const APRETADO = 450, QUIETO = 7; // ms y píxeles: de ahí en adelante es una pista o un arrastre
export const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 3.5H20v7.4l-8.8 8.8a1.6 1.6 0 0 1-2.3 0l-5.1-5.1a1.6 1.6 0 0 1 0-2.3z"/><path d="M9.6 10.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.7.6-.7 1.1M11.5 15.3v.1"/></svg>';

export function iniciarInterrogar(app) {
  const $ = (id) => document.getElementById(id), raiz = app.raiz, lienzo = app.renderer.domElement;
  const fichas = crearFichas(), tapado = crearTapado(raiz, { fuera: FUERA, control: CONTROL });
  let activo = false, que = 'todo', elegido = null, completo = false, escena = '', clave = '', falta = 0, ultima = 0;
  const titulo = $('modoTitulo'), medidor = document.createElement('canvas').getContext('2d');
  const cubiertos = new Map(); // objeto 3D → su capa de siempre
  const botones = new Map();   // «número:copia» → { el, … }
  const tapaDe = new Map();    // texto → { si, queda } (con lo que se está tapando ahora)

  /* ---------- piezas de la página ---------- */
  const zona = h('div', { id: 'itrFichas', class: 'itr-ui', role: 'group', 'aria-label': 'Elementos de la escena, sin nombre', hidden: true });
  const dicho = h('p', { id: 'itrVoz', class: 'itr-ui', role: 'status', 'aria-live': 'polite' });
  const cuenta = h('span', { class: 'itr-cuenta' }), ult = h('span', { class: 'itr-ult' });
  const bVer = h('button', { id: 'itrVer', class: 'btn', title: 'Ver la lista y elegir qué se tapa' }, cuenta, ult, h('span', { class: 'itr-i', html: IC.arriba }));
  const lista = h('div', { class: 'itr-lista', role: 'group', 'aria-label': 'Elementos' });
  const sQue = segmentado(QUE, que, (v) => { elegido = v; ponerQue(v); }), cajaQue = h('div', { class: 'itr-que' }, h('b', {}, 'Qué se tapa'), sQue);
  const caja = h('div', { id: 'itrCaja', class: 'ventanita', role: 'group', 'aria-label': 'Lista y opciones', hidden: true }, lista, cajaQue);
  const bSig = h('button', { id: 'itrSig', class: 'btn primario', title: 'Mostrar el siguiente (Av Pág o Espacio)', onclick: () => siguiente() }, h('span', { class: 'itr-largo' }, 'Mostrar el siguiente'), h('span', { class: 'itr-corto' }, 'Siguiente'));
  const bTodo = h('button', { id: 'itrTodo', class: 'btn', onclick: () => todo(!completo) });
  const bX = h('button', { id: 'itrX', class: 'btn itr-x', title: 'Volver a los nombres (I)', 'aria-label': 'Volver a los nombres', html: IC.x, onclick: () => poner(false) });
  const barra = h('div', { id: 'itrBarra', class: 'itr-ui', role: 'toolbar', 'aria-label': 'Sin nombres', hidden: true }, h('div', { class: 'itr-z' }, bVer, caja), bSig, bTodo, bX);
  $('lienzo').after(zona);
  raiz.append(barra, dicho);
  bVer.addEventListener('click', pintarLista); ventanita(bVer, caja);
  const btn = $('btnInterrogar');
  btn.addEventListener('click', () => { cerrarVentanitas(); poner(!activo); });
  const decir = (t) => { dicho.textContent = t; };
  const enVoz = (t) => String(t).replace(/\s*\n\s*/g, ', ');

  /* ---------- lo que se tapa en el 3D ---------- */
  const conTexto = (o) => (o.isSprite || o.userData.pintado) && typeof o.userData.dice === 'string' && o.userData.dice.trim();
  function cubrir(o, si) {
    if (si === cubiertos.has(o)) return;
    o.traverse((m) => { if (m !== o && !m.isMesh) return; if (si) { cubiertos.set(m, m.layers.mask); m.layers.mask = 0; } else if (cubiertos.has(m)) { m.layers.mask = cubiertos.get(m); cubiertos.delete(m); } });
    app.despertar();
  }
  const reglaDe = (t) => { let r = tapaDe.get(t); if (!r) { if (tapaDe.size > 600) tapaDe.clear(); r = { si: seTapa(t, que), queda: resto(t, que) }; tapaDe.set(t, r); } return r; };

  const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
  // el rectángulo del texto en la pantalla y, si nombra algo, el punto que nombra
  function lugarDe(o) {
    const { w: W, h: H } = app.vista, cam = app.camera, fijo = o.isSprite && !o.material.sizeAttenuation;
    o.getWorldPosition(_p); o.getWorldScale(_s);
    _v.copy(_p).applyMatrix4(cam.matrixWorldInverse);
    const prof = -_v.z;
    if (prof <= cam.near) return null;
    const ppu = H / (2 * (fijo ? 1 : prof) * Math.tan(cam.fov * Math.PI / 360));
    let w = _s.x * ppu, al = _s.y * ppu;
    if (!o.isSprite) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox; w *= max.x - min.x; al = Math.max(al * (max.y - min.y), _s.z * ppu * (max.z - min.z) * 0.6); }
    _p.project(cam);
    const x = (_p.x + 1) / 2 * W, y = (1 - _p.y) / 2 * H, c = o.isSprite ? o.center : { x: 0.5, y: 0.5 };
    const r = { x: x - c.x * w, y: y - (1 - c.y) * al, w, h: al, prof, px: null, py: null };
    if (o.userData.ancla) { _p.copy(o.userData.ancla).applyMatrix4(o.parent.matrixWorld).project(cam); r.px = (_p.x + 1) / 2 * W; r.py = (1 - _p.y) / 2 * H; }
    return r;
  }
  // ¿se vería ese letrero? (los que el motor de letreros apaga por no caber o estar lejos tampoco llevan ficha)
  const seVeria = (o) => { const lt = o.userData.lt; if (lt && o.userData.letrero) return lt.base * lt.fMeta > 0.2; return (Array.isArray(o.material) ? o.material[0] : o.material).opacity > 0.3; };

  /* ---------- cada cuadro ---------- */
  const textos3D = [];
  const juntar = (o) => { if (conTexto(o) && !(o.parent && o.parent.userData.pintado)) textos3D.push(o); };
  function nombresDeEjemplos() {
    const l = [], c = app.carrusel;
    if (c && c.items) for (const it of c.items) l.push(it.t);
    return l;
  }
  function sembrar() {
    const cosas = [], propias = app.ganchos.taparLista ? app.ganchos.taparLista(que) : null, { w: W, h: H } = app.vista;
    // la tabla periódica lleva su número en cada casilla: ella misma tapa lo suyo, y sus rótulos (grupo, período) orientan
    if (propias) { cosas.push(...propias); for (const o of textos3D) { cubrir(o, false); o.userData.itrN = 0; } fichas.registrar(cosas); return; }
    for (const o of textos3D) {
      const t = o.userData.dice, q = reglaDe(t);
      if (!q.si) { cubrir(o, false); o.userData.itrN = 0; continue; }
      const r = o.userData.itrR = lugarDe(o), ve = !!r && r.x + r.w > 0 && r.x < W && r.y + r.h > 0 && r.y < H && seVeria(o);
      o.userData.itrVe = ve;
      if (ve || o.userData.itrN) cosas.push({ id: o.uuid, texto: t, prio: o.userData.prio || (o.userData.letrero ? 0 : -1), x: r ? r.x : 0, y: r ? r.y : 0 });
    }
    // las leyendas de colores: el punto queda a la vista y su nombre pasa a ser otra ficha
    for (const e of leyendas) { const t = textoReal(e).trim(); if (t && t.length < 60 && reglaDe(t).si) cosas.push({ id: e, texto: t, prio: -3, x: 0, y: 1e4 }); }
    const n = fichas.registrar(cosas);
    for (const o of textos3D) {
      if (!reglaDe(o.userData.dice).si) continue;
      o.userData.itrN = n.get(o.uuid) || 0;
      const f = o.userData.itrN && fichas.ficha(o.userData.itrN);
      if (f && completo && f.estado !== 'visible') f.estado = 'visible'; // apareció algo nuevo con todo a la vista
      cubrir(o, completo ? false : !(f && f.estado === 'visible'));
    }
  }
  let leyendas = [];
  function buscarLeyendas() { leyendas = [...raiz.querySelectorAll('.leyenda .ley, .ley-n')].filter((e) => !e.closest(FUERA) && !e.querySelector('.ley-n') && e.getClientRects().length); }

  // lo que se sabe de cada ficha y qué se tapa en la página: solo se rehace si cambió algo que importe (un contador que corre, no)
  function repasarPagina() {
    const l = fichas.todas(), otros = nombresDeEjemplos();
    const k = [que, completo, otros.join('|'), ...l.map((f) => `${f.n}${f.estado[0]}${f.texto.replace(/\d+(?:[.,]\d+)*/g, '#')}`)].join('¦');
    if (k === clave) return;
    clave = k;
    if (completo) tapado.terminar(); else tapado.empezar(prepararSecretos({ fichas: l, otros, que }));
    // con su nombre tapado, el título cerrado se angosta y la cámara elegiría otro hueco: se le guarda el ancho de verdad
    const c = getComputedStyle(titulo); medidor.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    titulo.style.setProperty('--itr-ancho', `${Math.ceil(medidor.measureText(textoReal(titulo)).width)}px`);
    if (app.ganchos.tapar) app.ganchos.tapar({ activo: !completo, que, ve: (n) => completo || (fichas.ficha(n) || {}).estado === 'visible', conoce: conocidos(l) });
    pintarBarra();
  }

  const lados = () => (app.compacto() ? 30 : app.ajustes.docente && raiz.clientWidth >= 1100 ? 44 : 30);
  const puestos = [], porCerca = (a, b) => a.userData.itrN - b.userData.itrN || a.userData.itrR.prof - b.userData.itrR.prof;
  function ponerFichas() {
    const { w: W, h: H } = app.vista, L = lados(), area = app.letreros.zona().area || { x0: 0, y0: 0, x1: W, y1: H }, chico = app.compacto();
    const tope = chico ? (raiz.clientHeight < 520 ? 8 : 14) : 48, copias = chico ? 2 : 6, van = new Map();
    puestos.length = 0; for (const t of app.letreros.zona().tapas) puestos.push({ ...t, umbral: 0.05 });
    if (!barra.hidden && sitio.w) puestos.push({ x: sitio.x, y: sitio.y, w: sitio.w, h: sitio.h, umbral: 0.05 });
    for (const b of botones.values()) b.usa = false;
    let cuantas = 0;
    const l = textos3D.filter((o) => o.userData.itrN && o.userData.itrVe && reglaDe(o.userData.dice).si).sort(porCerca);
    // primero lo que ya se mostró: su letrero ocupa ese lugar
    for (const pasada of [true, false]) for (const o of l) {
      const n = o.userData.itrN, f = fichas.ficha(n), ve = f.estado === 'visible';
      if (ve !== pasada) continue;
      const k = van.get(n) || 0;
      if (k >= copias || (!ve && cuantas >= tope)) continue;
      const r = o.userData.itrR, q = reglaDe(o.userData.dice), id = `${n}:${k}`;
      let b = botones.get(id);
      if (!b) b = nuevoBoton(id, n);
      const alto = ve ? Math.max(20, Math.round(L * 0.56)) : L, txt = ve ? '' : f.estado === 'pista' ? pista(f.texto) : q.queda;
      escribirBoton(b, n, f, txt, ve, alto);
      const ancho = ve ? alto : b.ancho || alto;
      // la ficha va donde estaba el texto, por el lado de lo que nombra; ya mostrada, queda chica en la esquina de su nombre
      let cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (ve) { cx = r.x - alto * 0.35; cy = r.y + Math.min(r.h / 2, alto * 0.6); } else if (r.px !== null && r.w > ancho) { cx = Math.min(Math.max(r.px, r.x + ancho / 2), r.x + r.w - ancho / 2); cy = Math.min(Math.max(r.py, r.y + alto / 2), Math.max(r.y + alto / 2, r.y + r.h - alto / 2)); }
      if (cx < area.x0 - alto || cx > area.x1 + alto || cy < area.y0 - alto || cy > area.y1 + alto) continue;
      const base = { x: cx - ancho / 2, y: cy - alto / 2, w: ancho, h: alto };
      let en = base;
      if (ve) puestos.push({ x: r.x, y: r.y, w: r.w, h: r.h, umbral: 0.1 }); else {
        const hueco = elegirHueco(base, puestos, null, b.lugar ? [b.lugar, ...LUGARES] : LUGARES, 3 * L);
        if (!hueco) { if (k) continue; } else { en = hueco; b.lugar = [hueco.dx / ancho, hueco.dy / alto]; }
        en = { ...en, x: Math.min(Math.max(en.x, area.x0), Math.max(area.x0, area.x1 - ancho)), y: Math.min(Math.max(en.y, area.y0), Math.max(area.y0, area.y1 - alto)) };
        puestos.push({ x: en.x, y: en.y, w: ancho, h: alto, umbral: 0.08 }); cuantas++;
      }
      van.set(n, k + 1); b.usa = true;
      const x = Math.round(en.x), y = Math.round(en.y);
      if (b.x !== x || b.y !== y) { b.x = x; b.y = y; b.el.style.transform = `translate(${x}px, ${y}px)`; }
      b.w = ancho; b.h = alto; b.suyo = ve ? r : null;
      if (b.el.hidden) b.el.hidden = false;
    }
    for (const b of botones.values()) if (!b.usa && !b.el.hidden) { if (b.el === document.activeElement) bSig.focus({ preventScroll: true }); b.el.hidden = true; }
  }
  function nuevoBoton(id, n) {
    const el = h('button', { class: 'itr-f', 'data-n': String(n), hidden: true, onclick: () => alternar(n), onkeydown: (e) => { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); e.stopPropagation(); darPista(n); } } });
    const b = { el, n, k: '', x: null, y: null, ancho: 0, lugar: null, usa: false, w: 0, h: 0, suyo: null };
    botones.set(id, b);
    const despues = [...zona.children].find((c) => +c.dataset.n > n); // con Tab se recorren en orden
    zona.insertBefore(el, despues || null);
    return b;
  }
  const conBandas = (t) => t.split(BANDA).flatMap((p, i) => [i ? h('i', { class: 'itr-raya', 'aria-hidden': 'true' }) : null, p || null]);
  function escribirBoton(b, n, f, txt, ve, alto) {
    const k = [n, f.estado, txt, alto].join('|');
    if (b.k === k) return;
    b.k = k; b.lugar = null;
    b.el.className = `itr-f${ve ? ' itr-vista' : ''}${txt ? ' itr-larga' : ''}`;
    b.el.style.setProperty('--l', `${alto}px`);
    b.el.replaceChildren(h('b', {}, String(n)), txt ? h('span', {}, ...conBandas(txt.replace(/\n/g, ' '))) : '');
    b.el.setAttribute('aria-pressed', String(ve));
    b.el.setAttribute('aria-label', ve ? `Elemento ${n}: ${enVoz(f.texto)}. Toque para taparlo` : f.estado === 'pista' ? `Elemento ${n}, empieza con ${pista(f.texto)[0]}` : txt ? `Elemento ${n}: ${txt.split(BANDA).join('…')}` : `Elemento ${n}, sin nombre`);
    b.el.hidden = false; b.ancho = txt ? b.el.offsetWidth : alto;
  }

  /* ---------- la barra ---------- */
  const sitio = { x: 0, y: 0, w: 0, h: 0 };
  function pintarBarra() {
    const c = fichas.cuenta(), f = ultima && fichas.ficha(ultima);
    cuenta.textContent = c.de ? `${c.van} de ${c.de}` : 'Sin números';
    ult.textContent = f && f.estado === 'visible' ? `${f.n} · ${enVoz(f.texto)}` : '';
    bVer.setAttribute('aria-label', `${c.de ? `${c.van} de ${c.de} a la vista` : 'Aquí no hay letreros que tapar'}. Ver la lista y elegir qué se tapa`);
    bSig.disabled = completo || !c.de;
    bTodo.textContent = completo ? 'Tapar todo' : 'Mostrar todo';
    if (!caja.hidden) pintarLista();
  }
  function pintarLista() {
    const foco = lista.contains(document.activeElement) ? document.activeElement.dataset.n : null;
    lista.replaceChildren(...fichas.todas().map((f) => h('button', { class: 'itr-op', 'data-n': String(f.n), 'aria-pressed': String(f.estado === 'visible'), onclick: () => alternar(f.n) }, h('b', {}, String(f.n)), h('span', {}, f.estado === 'visible' ? enVoz(f.texto) : f.estado === 'pista' ? pista(f.texto) : 'sin nombre'))));
    lista.hidden = !lista.children.length;
    if (foco) { const b = lista.querySelector(`[data-n="${foco}"]`); if (b) b.focus({ preventScroll: true }); }
    sQue.poner(que);
  }
  // abajo y al centro de lo que queda libre, sobre la frase de ayuda y los botones del pie. No cuenta para la cámara
  function ubicarBarra() {
    const z = app.letreros.zona(), a = z.area;
    if (!a) return;
    const w = barra.offsetWidth, al = barra.offsetHeight;
    let x = Math.round(Math.min(Math.max((a.x0 + a.x1 - w) / 2, 6), raiz.clientWidth - w - 6)), y = Math.round(a.y1 - al - 6);
    for (let v = 0; v < 3; v++) for (const t of z.tapas) if (t.x < x + w && t.x + t.w > x && t.y < y + al && t.y + t.h > y) y = Math.round(t.y - al - 6);
    y = Math.max(6, y);
    if (sitio.x !== x || sitio.y !== y || sitio.w !== w || sitio.h !== al) { Object.assign(sitio, { x, y, w, h: al }); barra.style.transform = `translate(${x}px, ${y}px)`; }
  }

  /* ---------- lo que hace la persona ---------- */
  function contar(f) {
    if (!f) return;
    if (f.estado === 'visible') { ultima = f.n; decir(`Elemento ${f.n}: ${enVoz(f.texto)}.`); } else if (f.estado === 'pista') decir(`Elemento ${f.n}, empieza con ${pista(f.texto)[0]}.`); else { if (ultima === f.n) ultima = 0; decir(`Elemento ${f.n}, tapado.`); }
    const c = fichas.cuenta();
    completo = c.de > 0 && c.van === c.de; // con la última se destapa también lo que no tenía número
    yaMismo();
  }
  // que se note al tiro, sin esperar el próximo cuadro
  function yaMismo() { clave = ''; actualizar(0); app.despertar(); }
  function alternar(n) { if (completo) completo = false; contar(fichas.alternar(n)); }
  const darPista = (n) => contar(fichas.pista(n));
  function siguiente() { if (completo) return false; const f = fichas.siguiente(); contar(f); return !!f; }
  function anterior() { const f = fichas.anterior(); if (f) { completo = false; contar(f); } return !!f; }
  function todo(si) { fichas.todo(si); completo = si; ultima = 0; decir(si ? 'Todos los nombres a la vista.' : `Tapados de nuevo: ${fichas.cuenta().de} elementos.`); yaMismo(); }
  function ponerQue(v) { que = v; tapaDe.clear(); fichas.reiniciar(); completo = false; ultima = 0; for (const o of textos3D) o.userData.itrN = 0; yaMismo(); decir(`Se tapa: ${QUE.find(([q]) => q === v)[1].toLowerCase()}. ${fichas.cuenta().de} elementos.`); }

  const laEscena = () => `${app.modoId}/${app.subId || ''}/${app.carrusel && app.carrusel.valor ? app.carrusel.valor() : ''}`;
  function otraEscena() {
    textos3D.length = 0; app.scene.traverseVisible(juntar);
    escena = laEscena(); fichas.reiniciar(); completo = false; ultima = 0; tapaDe.clear();
    for (const [o, m] of cubiertos) o.layers.mask = m; // los de la escena anterior ya no están
    cubiertos.clear();
    if (!elegido) que = sugerido(app.modoId, [...textos3D.map((o) => o.userData.dice), ...(app.ganchos.taparLista ? app.ganchos.taparLista('todo').map((c) => c.texto) : [])]);
    for (const o of textos3D) o.userData.itrN = 0;
    clave = ''; falta = 0;
  }
  function actualizar(dt = 0) {
    if (!activo) return;
    if (escena !== laEscena()) otraEscena(); else { textos3D.length = 0; app.scene.traverseVisible(juntar); }
    if (app.senas) app.senas.tapar(!completo && (que === 'todo' || que === 'formulas'));
    falta -= dt;
    if (falta <= 0) { falta = 0.3; buscarLeyendas(); }
    sembrar(); repasarPagina(); ubicarBarra(); ponerFichas();
    if (!completo) { const c = fichas.cuenta(), t = c.de ? `${c.van} de ${c.de}` : 'Sin números'; if (cuenta.textContent !== t) pintarBarra(); }
  }
  function poner(v) {
    v = !!v && app.modoId !== 'inicio';
    if (v === activo) return;
    activo = v;
    cerrarVentanitas();
    app.letreros.forzar(v ? 'todos' : null);
    raiz.classList.toggle('sin-nombres', v);
    zona.hidden = barra.hidden = !v;
    if (v) {
      otraEscena(); sQue.poner(que); barra.hidden = false; app.letreros.actualizar(0); actualizar(0); pintarBarra();
      const c = fichas.cuenta();
      decir(c.de ? `Sin nombres: ${c.de} elementos con número. Av Pág o Espacio muestra el siguiente.` : 'Sin nombres. En esta vista no hay letreros que tapar.');
    } else {
      tapado.terminar(); clave = '';
      for (const [o, m] of cubiertos) o.layers.mask = m;
      cubiertos.clear();
      for (const o of textos3D) { delete o.userData.itrN; delete o.userData.itrR; delete o.userData.itrVe; }
      textos3D.length = 0; leyendas = []; elegido = null; tapaDe.clear(); fichas.reiniciar();
      if (app.senas) app.senas.tapar(false);
      if (app.ganchos.tapar) app.ganchos.tapar({ activo: false, que, ve: () => true, conoce: () => true });
      if (zona.contains(document.activeElement) || barra.contains(document.activeElement)) lienzo.focus && document.activeElement.blur();
      botones.clear(); zona.replaceChildren(); sitio.w = 0;
      decir('Los nombres están de vuelta.');
    }
    btn.setAttribute('aria-pressed', String(v));
    if (app.momentos) app.momentos.repintar();
    app.despertar();
  }

  /* ---------- tocar una ficha: el toque pasa por el lienzo, así la vista se puede girar aunque el dedo parta sobre una ---------- */
  const bajo = (e) => {
    if (!activo || e.target !== lienzo) return null;
    const r = app.vista.rect, x = e.clientX - r.left, y = e.clientY - r.top, m = e.pointerType === 'mouse' ? 1 : 7; // con el dedo, 44 px
    let mejor = null;
    for (const b of botones.values()) {
      if (b.el.hidden) continue;
      const d = Math.max(b.x - x, 0, x - b.x - b.w) + Math.max(b.y - y, 0, y - b.y - b.h);
      if (d <= m && (!mejor || d < mejor.d)) mejor = { b, d };
      const s = b.suyo; if (s && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h && !mejor) mejor = { b, d: 9 }; // el nombre ya mostrado
    }
    return mejor && mejor.b;
  };
  let gesto = null;
  const soltar = () => { if (gesto) { clearTimeout(gesto.t); gesto = null; } };
  window.addEventListener('pointerdown', (e) => {
    soltar();
    const b = (e.button === 0 || e.pointerType !== 'mouse') && e.isPrimary && bajo(e);
    if (!b) return;
    gesto = { n: b.n, x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(() => { if (gesto) { const n = gesto.n; gesto.pista = true; darPista(n); } }, APRETADO) };
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!activo) return;
    if (gesto && e.pointerId === gesto.id && Math.hypot(e.clientX - gesto.x, e.clientY - gesto.y) > QUIETO) soltar();
    if (e.pointerType === 'mouse' && !e.buttons) zona.classList.toggle('itr-mano', !!bajo(e));
  }, { capture: true, passive: true });
  window.addEventListener('pointerup', (e) => { const g = gesto; soltar(); if (g && g.id === e.pointerId && !g.pista) alternar(g.n); }, true);
  window.addEventListener('pointercancel', soltar, true);
  // en la explicación también se puede tocar la banda de una ficha
  raiz.addEventListener('click', (e) => { const b = activo && e.target.closest && e.target.closest('itr-b[data-n]'); if (b && !b.closest('button, a, label')) alternar(+b.dataset.n); });

  app.alEntrar.push(() => { if (activo && app.modoId === 'inicio') poner(false); else if (activo) otraEscena(); });
  app.interrogar = {
    get activo() { return activo; },
    alternar: () => { if (app.modoId !== 'inicio') poner(!activo); },
    tapar: (v) => { elegido = v; ponerQue(v); }, // qué se tapa: todo, nombres, formulas o numeros
    poner, actualizar, alternarFicha: alternar, siguiente, anterior, todo,
    /** ¿ese toque cayó en una ficha? Entonces la escena no lo recibe (interaccion.js) */
    toma: (e) => !!bajo(e) || !!gesto,
    /** Av Pág y Espacio muestran el siguiente; Re Pág vuelve a tapar el último. Con todo a la vista, siguen haciendo lo de siempre */
    tecla(e) {
      if (!activo || e.ctrlKey || e.metaKey || e.altKey || escribiendo(e) || hayDialogo()) return false;
      if (app.momentos && app.momentos.estado().negro) return false;
      if (e.key === 'PageDown' || (e.key === ' ' && !app.inmersiva && !(e.target.closest && e.target.closest('button, a, summary, [role="button"], input')))) { if (completo || !fichas.cuenta().de) return false; if (!e.repeat) siguiente(); return true; }
      if (e.key === 'PageUp') { if (!fichas.cuenta().van) return false; if (!e.repeat) anterior(); return true; }
      return false;
    },
    escape() { if (!activo) return false; const s = app.momentos.estado(); if (s.negro || s.muestra || s.abierta) return false; poner(false); return true; },
    /** ¿se está tapando esto ahora? ('nombres', 'formulas' o 'numeros'): para lo que una sección pinta por su cuenta */
    tapa: (c) => activo && !completo && (que === 'todo' || que === c),
    rect: () => (activo && sitio.w ? sitio : null),
    /** Hace algo con todos los nombres a la vista y deja cada ficha como estaba: la pauta de una lámina. La página no se destapa */
    async conTodo(f) {
      const antes = fichas.foto(), c = completo, poner_ = () => { sembrar(); ponerFichas(); };
      fichas.todo(true); completo = true; poner_();
      try { return await f(); } finally { completo = c; fichas.reponer(antes); poner_(); }
    },
    /** Las fichas también salen en la imagen que se guarda: sirve de guía para responder por escrito. tonos: sus colores, si va sobre papel */
    pintarEn(cx, W, H, tonos = null) {
      if (!activo) return;
      const c = getComputedStyle(document.documentElement), v = (n) => (tonos && tonos[n]) || c.getPropertyValue(n).trim(), k = W / app.vista.w;
      cx.save(); cx.scale(k, H / app.vista.h); cx.textBaseline = 'middle'; cx.textAlign = 'center';
      for (const b of botones.values()) {
        if (b.el.hidden) continue;
        const ve = b.el.classList.contains('itr-vista'), t = b.el.querySelector('span');
        cx.beginPath(); cx.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, b.h / 2);
        cx.fillStyle = v(ve ? '--ok' : '--sup'); cx.fill(); cx.lineWidth = 2; cx.strokeStyle = v(ve ? '--sobre-ok' : '--vivo'); cx.stroke();
        cx.fillStyle = v(ve ? '--sobre-ok' : '--tinta'); cx.font = `900 ${Math.round(b.h * 0.56)}px Nunito, sans-serif`;
        cx.fillText(String(b.n), t ? b.x + b.h / 2 : b.x + b.w / 2, b.y + b.h / 2 + 1);
        if (t) { cx.textAlign = 'left'; cx.font = `800 ${Math.round(b.h * 0.46)}px Nunito, sans-serif`; cx.fillText([...t.childNodes].map((q) => (q.nodeType === 3 ? q.data : '▬')).join(''), b.x + b.h, b.y + b.h / 2 + 1); cx.textAlign = 'center'; }
      }
      cx.restore();
    },
    estado: () => ({ activo, que, completo, ultima, fichas: fichas.todas().map((f) => ({ ...f })), ...fichas.cuenta(), tapados: tapado.cuantos(), cubiertos: cubiertos.size, botones: [...botones.values()].filter((b) => !b.el.hidden).map((b) => ({ n: b.n, x: b.x, y: b.y, w: b.w, h: b.h, ve: !!b.suyo })), barra: { ...sitio } }),
  };
  return app.interrogar;
}
