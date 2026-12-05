// Tema 2 · Arma un átomo y su configuración electrónica
import * as THREE from 'three';
import { h, aviso, seccion, interruptor, num, panelDerecho } from '../ui.js';
import { EL, porZ, configuracion, configTexto, configAbreviada, porNivel, ultimoElectron, ORDEN, CAP, esMetal, electronesValencia } from '../quimica.js';
import { GEO, matColor, spriteTexto } from '../graficos.js';
import { reiniciarUI, liberarGrupo, texto, vista, letrero, capasElectrones, COLOR_CAPA, barraSubs, reenviarEscena } from './comun.js';
import { escenaIsotopos } from './escenas/isotopos.js';
import { escenaParticulas } from './escenas/particulas.js';

const ESCENAS = { isotopos: escenaIsotopos, particulas: escenaParticulas };
const PARTES = [['armar', 'Arma un átomo', 'Z, A y configuración'], ['isotopos', 'Isótopos', 'Mismo Z, distinto A'], ['particulas', 'Partículas', 'Masa y tamaño']];
let esc = null;
import { cargaTexto } from '../ui.js';

let grupo = null, est = null, ui = {};
const MAX = { p: 36, n: 50, e: 40 };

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
    s.push(`<line x1="${pa[0]}" y1="${pa[1]}" x2="${pb[0]}" y2="${pb[1]}" stroke="${lleno.has(b) ? '#1E6BFF' : '#D5DBE5'}" stroke-width="${lleno.has(b) ? 2 : 1}"/>`);
  }
  filas.forEach((n, i) => tipos.forEach((t, j) => {
    const o = `${n}${t}`;
    if (!ORDEN.includes(o)) return;
    const e = lleno.get(o) || 0;
    const full = e === CAP[t];
    s.push(`<circle cx="${cx(j)}" cy="${cy(i)}" r="12" fill="${e ? (full ? '#1E6BFF' : '#8FB4FF') : '#FFFFFF'}" stroke="${e ? '#1E5AA8' : '#C9D1DE'}"/>`);
    s.push(`<text x="${cx(j)}" y="${cy(i) + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${e ? '#FFFFFF' : '#586378'}">${o}${e ? '' : ''}</text>`);
    if (e) s.push(`<text x="${cx(j) + 15}" y="${cy(i) - 6}" font-size="9" font-weight="800" fill="#1E5AA8">${e}</text>`);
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
  const el = p ? porZ(p) : null;
  const q = p - e;
  const tipo = !p ? 'Sin protones no hay elemento.' : q === 0 ? 'Átomo neutro: igual número de protones y electrones.' : q > 0 ? `Catión (ion positivo): perdió ${q} ${q > 1 ? 'electrones' : 'electrón'}.` : `Anión (ion negativo): ganó ${-q} ${-q > 1 ? 'electrones' : 'electrón'}.`;
  const comun = el ? Math.max(0, Math.round(el.m) - p) : 0;
  ui.ident.innerHTML = `${notacion(p, n, e)}<div class="ident-t"><b>${el ? el.n : 'Ninguno'}</b><span>${tipo}</span>${el ? `<span>Número atómico Z = ${p} · número másico A = ${p + n}</span>${n !== comun ? `<span class="suave">El isótopo más abundante tiene ${comun} neutrones.</span>` : '<span class="suave">Es el isótopo más abundante.</span>'}` : ''}</div>`;
  if (!e) { ui.conf.innerHTML = '<p class="ptxt suave">Agregue electrones para ver su configuración.</p>'; return; }
  const conf = configuracion(e, e === p ? p : -1);
  const ue = ultimoElectron(conf);
  const niv = porNivel(conf);
  const ve = el && e === p && (el.b === 's' || el.b === 'p') ? electronesValencia(el.s) : null;
  ui.conf.innerHTML =
    `<p class="config">${configTexto(conf)}</p><p class="config suave">${configAbreviada(conf)}</p>` +
    `<div class="leyenda">${niv.map((c, k) => `<div class="ley"><span class="punto" style="background:${COLOR_CAPA[k]}"></span>Capa ${k + 1}${k === niv.length - 1 && niv.length > 1 ? ' (de valencia)' : ''}<b>${c} e⁻</b></div>`).join('')}</div>` +
    `<dl class="fl"><dt>Electrones por nivel</dt><dd>${niv.join(', ')}</dd>` +
    (ve != null ? `<dt>Electrones de valencia</dt><dd>${ve} (nivel ${niv.length})</dd>` : '') +
    (el && e === p ? `<dt>Período · grupo</dt><dd>${el.p} · ${el.g ?? '—'}</dd>` : '') +
    (ue ? `<dt>Último electrón</dt><dd>n = ${ue.n}, l = ${ue.l}, m = ${ue.m}, s = ${ue.s}</dd>` : '') + '</dl>' +
    `<div class="moller-cont">${moller(conf)}</div>` + cajas(conf);
}

function cambiar(app, k, d) {
  const v = est[k] + d;
  if (v < 0 || v > MAX[k]) return;
  if (k === 'p' && v === 0) { aviso('Un átomo necesita al menos un protón.', 'alerta'); return; }
  est[k] = v;
  const antes = est.radio;
  construir3D(app);
  actualizarPanel(app);
  if (Math.abs(est.radio - antes) > 0.5) vista(app, new THREE.Vector3(0, 0.5, 0), est.radio * 3.2 + 5, new THREE.Vector3(0, 0.15, 1));
  if (k === 'p') aviso(`Con ${v} protones el elemento es ${porZ(v).n.toLowerCase()}: el número de protones define al elemento.`, 'ok', 3000);
  if (k === 'n') aviso('Cambiar los neutrones forma otro isótopo del mismo elemento.', 'info', 2600);
}

function ir(app, z) {
  const el = porZ(z);
  est.p = z; est.e = z; est.n = Math.max(0, Math.round(el.m) - z);
  construir3D(app); actualizarPanel(app);
  vista(app, new THREE.Vector3(0, 0.5, 0), est.radio * 3.2 + 5, new THREE.Vector3(0, 0.15, 1));
}

export const atomo = {
  ...reenviarEscena(() => esc),
  entrar(app, sub = 'armar') {
    grupo = new THREE.Group(); app.scene.add(grupo);
    barraSubs(app, 'atomo', PARTES, ESCENAS[sub] ? sub : 'armar');
    if (ESCENAS[sub]) { esc = ESCENAS[sub](app, grupo); return; }
    est = { p: 6, n: 6, e: 6, g: null };
    const fila = (k, nombre, color) => {
      const val = h('b', { class: 'cnt-v' }, '0');
      ui['n' + k] = val;
      return h('div', { class: 'contador' }, h('span', { class: 'punto', style: { background: color } }), h('span', { class: 'cnt-n' }, nombre),
        h('button', { class: 'cnt-b', 'aria-label': `Quitar ${nombre.toLowerCase()}`, onclick: () => cambiar(app, k, -1) }, '−'), val,
        h('button', { class: 'cnt-b', 'aria-label': `Agregar ${nombre.toLowerCase()}`, onclick: () => cambiar(app, k, 1) }, '+'));
    };
    ui.ident = h('div', { class: 'ident' });
    ui.conf = h('div');
    const sel = h('select', { class: 'sel', onchange: (ev) => ir(app, +ev.target.value) },
      h('option', { value: '' }, 'Ir a un elemento…'),
      ...Array.from({ length: 36 }, (_, i) => h('option', { value: i + 1 }, `${i + 1} · ${porZ(i + 1).n}`)));
    app.panel.append(
      texto('Agregue o quite partículas y mire cómo cambia el átomo. Los <b>protones</b> definen qué elemento es; los <b>neutrones</b>, el isótopo; y los <b>electrones</b>, si es un átomo neutro o un ion.'),
      h('div', { 'data-dock': '' }, fila('p', 'Protones', '#E5484D'), fila('n', 'Neutrones', '#9AA3B2'), fila('e', 'Electrones', '#2B6FE0'), sel),
      seccion('Qué elemento es', ui.ident),
    );
    // la configuración electrónica es extensa: va en su propio panel a la derecha, que se puede plegar
    const pd = panelDerecho(app, 'Configuración electrónica');
    pd.cuerpo.append(ui.conf, texto('Los electrones se ubican según el diagrama de Möller (siguiendo las flechas). En cada orbital caben 2 electrones con espín opuesto, y dentro de un subnivel primero se ubica uno por orbital (regla de Hund).', 'suave'));
    construir3D(app); actualizarPanel(app);
    vista(app, new THREE.Vector3(0, 0.5, 0), est.radio * 3.2 + 5, new THREE.Vector3(0, 0.15, 1));
  },
  salir(app) { if (esc) { esc.salir(); esc = null; } liberarGrupo(app, grupo); grupo = null; est = null; ui = {}; },
  actualizar(app, dt, t) {
    if (esc) { esc.actualizar(dt, t); return; }
    if (!est) return;
    for (const e of est.elec) { e.f += e.w * 0.85 * dt; e.m.position.set(Math.cos(e.f) * e.r, Math.sin(e.f) * e.r, 0); }
    if (est.nuc) est.nuc.rotation.y += dt * 0.4;
  },
  caja() { return esc ? esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
  estado() { return est; },
};
