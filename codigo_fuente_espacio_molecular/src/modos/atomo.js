// Tema 2 · Arma un átomo y su configuración electrónica
import * as THREE from 'three';
import { h, aviso, boton, interruptor, num, controlesPantalla, quitarPanelDer, cerrarHojaCon, pestanasTeclado, enTope, COMPACTO, IC } from '../ui.js';
import { EL, porZ, configuracion, configTexto, configAbreviada, porNivel, ultimoElectron, ORDEN, CAP, esMetal, electronesValencia } from '../quimica.js';
import { GEO, matColor, spriteTexto } from '../graficos.js';
import { reiniciarUI, liberarGrupo, texto, encuadrarVisible, letrero, capasElectrones, COLOR_CAPA, barraSubs, reenviarEscena } from './comun.js';
import { escenaIsotopos } from './escenas/isotopos.js';
import { escenaParticulas } from './escenas/particulas.js';

const ESCENAS = { isotopos: escenaIsotopos, particulas: escenaParticulas };
const PARTES = [['armar', 'Arma un átomo', 'Z, A y configuración'], ['isotopos', 'Isótopos', 'Mismo Z, distinto A'], ['particulas', 'Partículas', 'Masa y tamaño']];
let esc = null;
import { cargaTexto } from '../ui.js';
import { sonido } from '../sonido.js';

let grupo = null, est = null, ui = {};
const MAX = { p: 36, n: 50, e: 40 }, MIN = { p: 1, n: 0, e: 0 };

function construir3D(app) {
  if (est.g) liberarGrupo(app, est.g);
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  const { p, n, e } = est;
  const tot = p + n;
  const r = 0.26;
  const R = tot ? r * Math.cbrt(tot) * 1.08 : 0;
  const pts = [];
  for (let i = 0; i < tot; i++) {
    const k = (i + 0.5) / tot, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
    pts.push(new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)).multiplyScalar(R * Math.cbrt(k)));
  }
  // intercalar protones y neutrones
  const tipos = [];
  let pp = p, nn = n;
  for (let i = 0; i < tot; i++) { if (pp && (nn === 0 || pp / (pp + nn) >= 0.5 || i % 2 === 0)) { tipos.push('p'); pp--; } else { tipos.push('n'); nn--; } }
  est.nuc = new THREE.Group();
  pts.forEach((v, i) => {
    const m = new THREE.Mesh(GEO.esfera, matColor(tipos[i] === 'p' ? '#E5484D' : '#9AA3B2'));
    if (tipos[i] === 'p') m.userData.sena = '+'; // con las señas de Accesibilidad no depende solo del color
    m.scale.setScalar(r); m.position.copy(v); est.nuc.add(m);
  });
  g.add(est.nuc);
  const conf = configuracion(e, e === p ? p : -1);
  const niveles = porNivel(conf);
  const radio = (n) => 1.6 + R + (n - 1) * 1.35;
  const ext = niveles.length ? radio(niveles.length) : R + 1;
  const dist = ext * 3.2 + 5;
  est.elec = capasElectrones(g, niveles, radio, { rElectron: 0.15, altoEtq: 0.021 * dist, izquierda: true });
  est.radio = ext;
  const el = p ? porZ(p) : null;
  const q = p - e;
  const nombre = !el ? 'Sin protones' : q === 0 ? `${el.n} (${el.s}) · átomo neutro` : `Ion ${el.s}${cargaTexto(q)} · ${q > 0 ? 'catión' : 'anión'}`;
  const t = letrero(`${nombre} · ${p} p⁺ · ${n} n⁰ · ${e} e⁻`, 0.026 * dist);
  t.position.set(0, ext + 0.9 + 0.03 * dist, 0); g.add(t);
}

// el átomo entero, con su capa de más afuera y los letreros, en la parte libre de la pantalla
const verAtomo = (app) => encuadrarVisible(app, est.g, [0, 0.15, 1]);

function notacion(p, n, e) {
  const el = p ? porZ(p) : null;
  const q = p - e;
  const carga = q === 0 ? '' : `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}`;
  return `<div class="notacion"><span class="nt-a">${p + n}</span><span class="nt-z">${p}</span><span class="nt-s">${el ? el.s : '?'}</span><span class="nt-q">${carga}</span></div>`;
}

function moller(conf) {
  const lleno = new Map(conf);
  const filas = [1, 2, 3, 4, 5, 6, 7];
  const tipos = ['s', 'p', 'd', 'f'];
  const W = 250, H = 210, cx = (j) => 40 + j * 52, cy = (i) => 18 + i * 27;
  const s = [`<svg viewBox="0 0 ${W} ${H}" class="moller" role="img" aria-label="Diagrama de Möller">`];
  // diagonales (orden de llenado)
  const orden = ORDEN;
  for (let k = 0; k < orden.length - 1; k++) {
    const a = orden[k], b = orden[k + 1];
    const pa = [cx(tipos.indexOf(a[1])), cy(+a[0] - 1)], pb = [cx(tipos.indexOf(b[1])), cy(+b[0] - 1)];
    if ((+a[0] + tipos.indexOf(a[1])) !== (+b[0] + tipos.indexOf(b[1]))) continue;
    s.push(`<line x1="${pa[0]}" y1="${pa[1]}" x2="${pb[0]}" y2="${pb[1]}" stroke="${lleno.has(b) ? 'var(--vivo)' : 'var(--borde)'}" stroke-width="${lleno.has(b) ? 2 : 1}"/>`);
  }
  filas.forEach((n, i) => tipos.forEach((t, j) => {
    const o = `${n}${t}`;
    if (!ORDEN.includes(o)) return;
    const e = lleno.get(o) || 0;
    const full = e === CAP[t];
    s.push(`<circle cx="${cx(j)}" cy="${cy(i)}" r="12" fill="${e ? (full ? '#1E6BFF' : '#8FB4FF') : '#FFFFFF'}" stroke="${e ? '#1E5AA8' : '#C9D1DE'}"/>`);
    s.push(`<text x="${cx(j)}" y="${cy(i) + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="${e ? '#FFFFFF' : '#566175'}">${o}${e ? '' : ''}</text>`);
    if (e) s.push(`<text x="${cx(j) + 15}" y="${cy(i) - 6}" font-size="13" font-weight="800" style="fill:var(--vivo)">${e}</text>`);
  }));
  s.push('</svg>');
  return s.join('');
}

function cajas(conf) {
  return '<div class="cajas">' + conf.map(([o, e]) => {
    const l = 'spdf'.indexOf(o[1]), orb = 2 * l + 1;
    const cs = [];
    for (let i = 0; i < orb; i++) {
      const arriba = e > i, abajo = e > orb + i;
      cs.push(`<span class="caja">${arriba ? '↑' : ''}${abajo ? '↓' : ''}</span>`);
    }
    return `<div class="subn"><div class="fila-cajas">${cs.join('')}</div><small>${o}</small></div>`;
  }).join('') + '</div>';
}

function actualizarPanel(app) {
  const { p, n, e } = est;
  ui.np.textContent = p; ui.nn.textContent = n; ui.ne.textContent = e;
  for (const k of ['p', 'n', 'e']) { enTope(ui.menos[k], est[k] <= MIN[k]); enTope(ui.mas[k], est[k] >= MAX[k]); }
  const el = p ? porZ(p) : null;
  const q = p - e;
  const tipo = !p ? 'Sin protones no hay elemento.' : q === 0 ? 'Átomo neutro: igual número de protones y electrones.' : q > 0 ? `Catión (ion positivo): perdió ${q} ${q > 1 ? 'electrones' : 'electrón'}.` : `Anión (ion negativo): ganó ${-q} ${-q > 1 ? 'electrones' : 'electrón'}.`;
  const corto = q === 0 ? 'Átomo neutro' : `${q > 0 ? 'Catión' : 'Anión'} ${q > 0 ? '+' : '−'}${Math.abs(q)}`;
  const comun = el ? Math.max(0, Math.round(el.m) - p) : 0;
  const conf = e ? configuracion(e, e === p ? p : -1) : null;
  const niv = conf ? porNivel(conf) : [];
  ui.ficha.innerHTML = `${notacion(p, n, e)}<div class="ident-t"><b>${el ? el.n : 'Ninguno'}</b><span>Z = ${p} · A = ${p + n} · ${corto}</span><span class="suave">${conf ? `Electrones por nivel: ${niv.join(', ')}` : 'Sin electrones'}</span></div>`;
  const resumen = `<p class="ptxt">${tipo}</p>${!el ? '' : n !== comun ? `<p class="ptxt suave">El isótopo más abundante tiene ${comun} neutrones.</p>` : '<p class="ptxt suave">Es el isótopo más abundante.</p>'}`;
  if (!conf) {
    const falta = '<p class="ptxt suave">Agregue electrones para ver su configuración.</p>';
    ui.ver.resumen.innerHTML = resumen + falta; ui.ver.moller.innerHTML = falta; ui.ver.cajas.innerHTML = falta;
    return;
  }
  const ue = ultimoElectron(conf);
  const ve = el && e === p && (el.b === 's' || el.b === 'p') ? electronesValencia(el.s) : null;
  ui.ver.resumen.innerHTML = resumen +
    `<p class="config">${configTexto(conf)}</p><p class="config suave">${configAbreviada(conf)}</p>` +
    `<div class="leyenda">${niv.map((c, k) => `<div class="ley"><span class="punto" style="background:${COLOR_CAPA[k]}"></span>Capa ${k + 1}${k === niv.length - 1 && niv.length > 1 ? ' (de valencia)' : ''}<b>${c} e⁻</b></div>`).join('')}</div>` +
    '<dl class="fl">' +
    (ve != null ? `<dt>Electrones de valencia</dt><dd>${ve} (nivel ${niv.length})</dd>` : '') +
    (el && e === p ? `<dt>Período · grupo</dt><dd>${el.p} · ${el.g ?? '—'}</dd>` : '') +
    (ue ? `<dt>Último electrón</dt><dd>n = ${ue.n}, l = ${ue.l}, m = ${ue.m}, s = ${ue.s}</dd>` : '') + '</dl>';
  ui.ver.moller.innerHTML = `<div class="moller-cont">${moller(conf)}</div><p class="ptxt suave">Los electrones se ubican según el diagrama de Möller, siguiendo las flechas: primero los subniveles de menor energía.</p>`;
  ui.ver.cajas.innerHTML = cajas(conf) + '<p class="ptxt suave">En cada orbital caben 2 electrones con espín opuesto, y dentro de un subnivel primero se ubica uno por orbital (regla de Hund).</p>';
}

// panel derecho: elegir elemento en la cabecera, ficha compacta siempre a la vista y detalle por pestañas
const PESTANAS = [['resumen', 'Resumen'], ['moller', 'Möller'], ['cajas', 'Cajas']];
function panelAtomo(app) {
  quitarPanelDer(app);
  const sel = h('select', { class: 'sel pd-sel', 'aria-label': 'Ir a un elemento', onchange: (ev) => { if (ev.target.value) ir(app, +ev.target.value); } },
    h('option', { value: '' }, 'Ir a un elemento…'),
    ...Array.from({ length: 36 }, (_, i) => h('option', { value: i + 1 }, `${i + 1} · ${porZ(i + 1).n}`)));
  ui.sel = sel;
  ui.ficha = h('div', { class: 'pda-ficha' });
  ui.ver = {};
  PESTANAS.forEach(([id]) => { ui.ver[id] = h('div', { class: 'pda-ver', id: `pda-${id}`, role: 'tabpanel' }); });
  let actual = 'resumen', abierto = false;
  const tabs = PESTANAS.map(([id, t]) => h('button', { class: 'segb', role: 'tab', 'aria-controls': `pda-${id}`, onclick: () => { if (abierto && actual === id) poner(false); else { actual = id; poner(true); } } }, t));
  // la ficha compacta se ve al entrar (en el celular parte cerrada); la clase plegado esconde solo el detalle de las pestañas
  const el = h('aside', { class: 'panel-der pd-atomo' + (COMPACTO.matches ? ' oculto' : ''), 'aria-label': 'Ficha del átomo' },
    h('div', { class: 'pd-cab' }, sel, cerrarHojaCon(app, 'pd-plegar', 'la ficha del átomo')), ui.ficha,
    h('div', { class: 'seg pda-pest', role: 'tablist' }, ...tabs),
    h('div', { class: 'pd-cuerpo' }, ...Object.values(ui.ver)));
  function poner(v) {
    abierto = v;
    el.classList.toggle('plegado', !v);
    PESTANAS.forEach(([id], i) => { tabs[i].setAttribute('aria-selected', String(v && id === actual)); tabs[i].setAttribute('aria-pressed', String(v && id === actual)); ui.ver[id].hidden = id !== actual; });
    app.zonaCambio();
  }
  app.raiz.append(el); app.panelDer = el;
  app.ponerHoja({ el, nombre: 'Ficha del átomo', corto: 'Ficha', icono: IC.ficha });
  pestanasTeclado(el.querySelector('.pda-pest'));
  el.querySelector('.pda-pest').setAttribute('aria-label', 'Detalle del átomo');
  poner(false);
}

// bandejas: la partícula se arrastra hasta el átomo (o se toca para agregarla)
const PARTICULAS = [['p', 'Protones', 'protón', '#E5484D'], ['n', 'Neutrones', 'neutrón', '#9AA3B2'], ['e', 'Electrones', 'electrón', '#2B6FE0']];
let soltarFantasma = null;
function bandejas(app) {
  ui.menos = {}; ui.mas = {};
  return PARTICULAS.map(([k, nombre, uno, color]) => {
    const val = h('b', { class: 'cnt-v' }, '0');
    ui['n' + k] = val;
    const pila = h('button', { class: 'bd-pila', 'aria-label': `Agregar un ${uno}: tóquelo o arrástrelo hasta el átomo`, title: `Arrastre un ${uno} hasta el átomo` },
      ...[0, 1, 2].map(() => h('i', { style: { background: color } })));
    arrastrable(app, pila, k, uno, color);
    return h('div', { class: `bandeja bd-${k}` }, pila,
      h('div', { class: 'bd-cuenta' }, h('span', { class: 'cnt-n' }, nombre),
        h('div', { class: 'contador' },
          ui.menos[k] = h('button', { class: 'cnt-b', 'aria-label': `Quitar ${nombre.toLowerCase()}`, onclick: () => cambiar(app, k, -1) }, '−'), val,
          ui.mas[k] = h('button', { class: 'cnt-b', 'aria-label': `Agregar ${nombre.toLowerCase()}`, onclick: () => cambiar(app, k, 1) }, '+'))));
  });
}
function arrastrable(app, pila, k, uno, color) {
  let inicio = null, fantasma = null;
  const quitar = () => { if (fantasma) fantasma.remove(); fantasma = null; inicio = null; soltarFantasma = null; };
  pila.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    quitar();
    inicio = { x: e.clientX, y: e.clientY };
    soltarFantasma = quitar;
    try { pila.setPointerCapture(e.pointerId); } catch (_) {}
  });
  pila.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    if (!fantasma) {
      if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 6) return;
      fantasma = h('div', { class: 'fantasma-p', 'aria-hidden': 'true' }, h('i', { style: { background: color } }), h('span', {}, `Suelte el ${uno} en el átomo`));
      app.raiz.append(fantasma);
    }
    fantasma.style.left = `${e.clientX}px`; fantasma.style.top = `${e.clientY}px`;
    fantasma.classList.toggle('encima', document.elementFromPoint(e.clientX, e.clientY) === app.renderer.domElement);
  });
  pila.addEventListener('pointerup', (e) => {
    if (!inicio) return;
    const arrastrado = !!fantasma;
    quitar();
    if (!arrastrado || document.elementFromPoint(e.clientX, e.clientY) === app.renderer.domElement) cambiar(app, k, 1);
  });
  pila.addEventListener('pointercancel', quitar);
  pila.addEventListener('click', (e) => { if (e.detail === 0) cambiar(app, k, 1); }); // teclado
}

function cambiar(app, k, d) {
  const v = est[k] + d;
  if (v < 0) { aviso(`Ya no quedan ${k === 'n' ? 'neutrones' : 'electrones'} que quitar.`, 'info'); return; }
  if (v > MAX[k]) { aviso(`Aquí se puede llegar hasta ${MAX[k]} ${k === 'p' ? 'protones' : k === 'n' ? 'neutrones' : 'electrones'}.`, 'info'); return; }
  if (k === 'p' && v === 0) { aviso('Un átomo necesita al menos un protón.', 'alerta'); return; }
  est[k] = v;
  if (k === 'e') sonido.tocar('foton:electron'); else sonido.tocar('choque', { x: k === 'p' ? 0.35 : 0.1 });
  if (k === 'p') sonido.tocar('nota', { x: v / MAX.p }); // otro número de protones es otro elemento: otra nota
  if (ui.sel) ui.sel.value = '';
  const antes = est.radio;
  construir3D(app);
  actualizarPanel(app);
  if (Math.abs(est.radio - antes) > 0.5) verAtomo(app);
  if (k === 'p') aviso(`Con ${v} protones el elemento es ${porZ(v).n.toLowerCase()}: el número de protones define al elemento.`, 'ok', 3000, { explica: true });
  if (k === 'n') aviso('Cambiar los neutrones forma otro isótopo del mismo elemento.', 'info', 2600, { explica: true });
}

function ir(app, z) {
  const el = porZ(z);
  est.p = z; est.e = z; est.n = Math.max(0, Math.round(el.m) - z);
  construir3D(app); actualizarPanel(app);
  verAtomo(app);
}

export const atomo = {
  ...reenviarEscena(() => esc),
  entrar(app, sub = 'armar') {
    grupo = new THREE.Group(); app.scene.add(grupo);
    barraSubs(app, 'atomo', PARTES, ESCENAS[sub] ? sub : 'armar');
    if (ESCENAS[sub]) { esc = ESCENAS[sub](app, grupo); return; }
    est = { p: 6, n: 6, e: 6, g: null };
    app.panel.append(
      texto('Agregue o quite partículas y mire cómo cambia el átomo. Los <b>protones</b> definen qué elemento es; los <b>neutrones</b>, el isótopo; y los <b>electrones</b>, si es un átomo neutro o un ion.'),
      h('p', { class: 'ptxt', id: 'modeloCapas', html: 'Es el <b>modelo de capas</b>: sirve para contar electrones. En la realidad no giran en anillos y el núcleo es muchísimo más chico.' }),
      h('div', { class: 'acciones', 'data-quedar': true }, boton('Ver el modelo actual ›', () => app.irModo('modelos', 'cuantico'), 'mini')),
      texto('Arrastre una partícula desde su bandeja hasta el átomo, o use los botones − y +.', 'suave'),
    );
    controlesPantalla(app, ...bandejas(app));
    // con el panel cerrado (celular) la aclaración también se lee en la escena, y lleva al modelo actual
    app.anuncio.guia('Es el <b>modelo de capas</b>: sirve para contar electrones. <button class="fr-ir" data-ir="modelos/cuantico">Ver el modelo actual ›</button>');
    panelAtomo(app);
    construir3D(app); actualizarPanel(app);
    verAtomo(app);
  },
  salir(app) { if (soltarFantasma) soltarFantasma(); if (esc) { esc.salir(); esc = null; } liberarGrupo(app, grupo); grupo = null; est = null; ui = {}; },
  actualizar(app, dt, t) {
    if (esc) { esc.actualizar(dt, t); return; }
    if (!est) return;
    for (const e of est.elec) { e.f += e.w * 0.85 * dt; e.m.position.set(Math.cos(e.f) * e.r, Math.sin(e.f) * e.r, 0); }
    if (est.nuc) est.nuc.rotation.y += dt * 0.4;
  },
  caja() { return esc ? esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
  estado() { return est; },
};
