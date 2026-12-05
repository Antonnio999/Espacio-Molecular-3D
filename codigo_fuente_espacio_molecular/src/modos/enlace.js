// Tema 4 · Enlace químico
import * as THREE from 'three';
import { h, aviso, seccion, segmentado, interruptor, boton, num, formulaHTML, cargaTexto, sub as subTxt, notaEstado, destinoAvisos, panelDerecho } from '../ui.js';
import { EL, esMetal, esNoble, electronesValencia, valencia, tipoEnlace, regla, nobleCercano, configuracion, configTexto, configAbreviada, contar, formulaTexto, nombreDe, mcm, radioIon, colorDe, infoMol } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, flecha, ponerFlecha } from '../graficos.js';
import { Mundo, matFuerza } from '../mundo.js';
import { mostrarFichaMundo } from '../fichas.js';
import { paletaElementos } from '../panel_lab.js';
import { redIonica, redDiamante, redGrafito, redMetal } from '../redes.js';
import { reiniciarUI, liberarGrupo, texto, lista, rnd, vista, letrero, reenviarEscena } from './comun.js';
import { planCompuesto, ordenConstruccion } from '../compuestos.js';
import { formacion } from './formacion.js';
import { octeto } from './octeto.js';
import { escenaCompuestos } from './escenas/compuestos.js';

let sub = null, mundo = null, grupo = null, est = {}, cola = [], appRef = null, pausa = 0.45;

/* ---------- animación de formación: acercar y enlazar ---------- */
function encolar(pasos) { cola.push(...pasos); }
function procesarCola(dt) {
  if (!cola.length || !mundo) return;
  const p = cola[0];
  p.t = (p.t || 0) + dt;
  if (p.tipo === 'acercar') {
    if (!p.ini) { p.ini = p.a.p.clone(); const d = p.a.p.clone().sub(p.b.p).normalize(); p.fin = p.b.p.clone().addScaledVector(d, p.dist); p.campo = crearCampo(p.a, p.b); }
    const k = Math.min(1, p.t / p.dur);
    const f = k < 0.8 ? Math.pow(k / 0.8, 2.3) : 1 + 0.06 * Math.sin(Math.PI * (k - 0.8) / 0.2) * (1 - (k - 0.8) / 0.2);
    p.a.p.lerpVectors(p.ini, p.fin, f);
    actCampo(p.campo, k);
    if (k >= 1) cola.shift();
  } else if (p.tipo === 'enlazar') {
    // en el enlace iónico se ve viajar el electrón desde el metal hacia el no metal
    if (!p.volado && esMetal(p.a.s) !== esMetal(p.b.s) && !esNoble(p.a.s) && !esNoble(p.b.s)) {
      const [m, nm] = esMetal(p.a.s) ? [p.a, p.b] : [p.b, p.a];
      p.volado = true; p.enVuelo = true;
      volarElectron(m.p, nm.p, mundo.radio(m), mundo.radio(nm), () => { p.enVuelo = false; }, 0.75);
      return;
    }
    if (p.enVuelo) return;
    const r = mundo.enlazar(p.a, p.b, { guardar: false, colocar: p.colocar !== false });
    quitarCampos(p.a, p.b);
    if (r.msg && p.avisar !== false) aviso(r.msg, r.ok ? 'ok' : 'alerta', 3200);
    cola.shift();
    if (cola.length && cola[0].tipo !== 'esperar') cola.unshift({ tipo: 'esperar', dur: pausa });
  } else if (p.tipo === 'esperar') {
    if (p.t >= p.dur) cola.shift();
  } else if (p.tipo === 'fn') { p.f(); cola.shift(); }
}


/* ---------- campo de atracción mientras dos átomos se acercan ---------- */
let campos = [];
function crearCampo(a, b) {
  const ion = esMetal(a.s) !== esMetal(b.s);
  const g = new THREE.Group();
  const nube = new THREE.Mesh(GEO.esfera, matFuerza(ion ? '#F07A2E' : '#18B4D8')); nube.renderOrder = 3;
  const f1 = flecha('#1F9E4D', 0.05), f2 = flecha('#1F9E4D', 0.05);
  const t = spriteTexto('atracción', 0.3, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.95)', borde: '#8FD0A8', tam: 40, peso: 900, padding: 12, depthTest: false, orden: 20 });
  g.add(nube, f1, f2, t); grupo.add(g);
  const c = { a, b, g, nube, f1, f2, t, k: 0 };
  campos.push(c);
  return c;
}
function actCampo(c, k) { if (c) c.k = k; }
function posCampo(c) {
  const pa = c.a.p, pb = c.b.p;
  const d = pb.clone().sub(pa); const L = d.length() || 1e-6; d.multiplyScalar(1 / L);
  const ra = mundo.radio(c.a), rb = mundo.radio(c.b);
  const cerca = THREE.MathUtils.clamp(1 - (L - ra - rb) / 4, 0.1, 1);
  c.nube.position.copy(pa).lerp(pb, 0.5);
  c.nube.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
  c.nube.scale.set(L * 0.5, 0.18 + 0.22 * cerca, 0.18 + 0.22 * cerca);
  c.nube.material.uniforms.a.value = 0.12 + 0.5 * cerca;
  const lf = 0.45 + 0.75 * cerca;
  ponerFlecha(c.f1, pa.clone().addScaledVector(d, ra + 0.12), pa.clone().addScaledVector(d, ra + 0.12 + lf));
  ponerFlecha(c.f2, pb.clone().addScaledVector(d, -rb - 0.12), pb.clone().addScaledVector(d, -rb - 0.12 - lf));
  c.t.position.copy(c.nube.position).add(new THREE.Vector3(0, 0.75 + 0.2 * (1 - cerca), 0));
}
function quitarCampos(a, b) {
  campos = campos.filter(c => {
    if (a && !((c.a === a && c.b === b) || (c.a === b && c.b === a))) return true;
    if (c.g.parent) c.g.parent.remove(c.g);
    c.nube.material.dispose(); c.t.material.dispose();
    return false;
  });
}

/* ---------- metal con metal: iones positivos rodeados por un mar de electrones ---------- */
let mar = null;
const ALEACIONES = {
  'Cu|Zn': 'Latón: llaves, bisagras e instrumentos de viento como la trompeta.',
  'Cu|Sn': 'Bronce: estatuas, medallas y campanas.',
  'Au|Cu': 'Oro de joyería (oro de 18 quilates): el cobre lo hace más duro.',
  'Ag|Cu': 'Plata de ley (925): joyas y cubiertos.',
  'Ag|Au': 'Oro blanco y joyas antiguas como el electro.',
  'Fe|Zn': 'Acero galvanizado: el zinc protege al hierro de la corrosión (techos y clavos).',
};
function construirMetal(a, b) {
  quitarMar();
  mundo.limpiar();
  const g = new THREE.Group(); grupo.add(g);
  const nx = 4, ny = 2, nz = 2, paso = 2.5;
  let ne = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const s = (i + j + k) % 2 === 0 ? a : b;
    const q = valencia(s) || 1; ne += q;
    mundo.agregarAtomo(s, new THREE.Vector3((i - (nx - 1) / 2) * paso, (j - (ny - 1) / 2) * paso, (k - (nz - 1) / 2) * paso), { qx: q, fijo: true });
  }
  const caja = new THREE.Vector3(nx * paso / 2, ny * paso / 2, nz * paso / 2);
  const brillo = new THREE.Mesh(new THREE.BoxGeometry(caja.x * 2, caja.y * 2, caja.z * 2), new THREE.MeshBasicMaterial({ color: '#2B6FE0', transparent: true, opacity: 0.07, depthWrite: false }));
  const n = Math.min(90, ne * 2);
  const inst = new THREE.InstancedMesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.7 }), n);
  const el = []; for (let i = 0; i < n; i++) el.push({ p: new THREE.Vector3(rnd(-1, 1) * caja.x, rnd(-1, 1) * caja.y, rnd(-1, 1) * caja.z), v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(2) });
  const t = spriteTexto(a === b ? `Enlace metálico: ${EL[a].n.toLowerCase()} sólido` : 'Enlace metálico: aleación', 0.5, { color: '#7A5A00', fondo: 'rgba(255,248,225,0.96)', borde: '#E0C060', tam: 46, peso: 900, padding: 16, depthTest: false, orden: 20 });
  t.position.set(0, caja.y + 1.4, 0);
  const t2 = spriteTexto('iones positivos en un mar de electrones (azul)', 0.36, { color: '#1E5AA8', contorno: '#FFFFFF', tam: 42, peso: 800, depthTest: false, orden: 20 });
  t2.position.set(0, -caja.y - 1.1, 0);
  g.add(brillo, inst, t, t2);
  mar = { g, inst, el, caja, brillo };
}
function actMar(dt) {
  if (!mar) return;
  const c = mar.caja;
  mar.el.forEach((e, i) => {
    e.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 6)).clampLength(0, 2.6);
    e.p.addScaledVector(e.v, dt);
    for (const k of ['x', 'y', 'z']) if (Math.abs(e.p[k]) > c[k]) { e.p[k] = Math.sign(e.p[k]) * c[k]; e.v[k] *= -1; }
    _m.compose(e.p, _q, _sv.setScalar(0.11)); mar.inst.setMatrixAt(i, _m);
  });
  mar.inst.instanceMatrix.needsUpdate = true;
}
function quitarMar() {
  if (!mar) return;
  if (mar.g.parent) mar.g.parent.remove(mar.g);
  mar.brillo.geometry.dispose(); mar.brillo.material.dispose(); mar.inst.dispose();
  mar.g.children.forEach(o => { if (o.isSprite) o.material.dispose(); });
  mar = null;
}
const vidaHTML = (formula) => { const m = formula ? infoMol(formula) : null; return m ? `<p class="vida"><b>En la vida real:</b> ${m.v}</p>` : ''; };

/* ---------- electrones que viajan (enlace iónico y formación de iones) ---------- */
let vuelos = [];
function limpiarVuelos() { vuelos.forEach(v => { if (v.m.parent) v.m.parent.remove(v.m); }); vuelos = []; }
const MAT_E = () => new THREE.MeshStandardMaterial({ color: '#FFC83D', emissive: '#FFB000', emissiveIntensity: 1.1, roughness: 0.3 });
function volarElectron(desde, hasta, rDesde = 0.5, rHasta = 0.5, fin = null, dur = 0.8, fundir = '') {
  const m = new THREE.Mesh(GEO.esferaB, MAT_E()); m.scale.setScalar(0.17);
  const t = spriteTexto('e⁻', 0.32, { color: '#9A6400', contorno: '#FFFFFF', tam: 48, peso: 900, depthTest: false, orden: 22 });
  t.position.set(0, 2.2, 0); t.scale.multiplyScalar(1 / 0.17); m.add(t);
  const d = hasta.clone().sub(desde); const L = d.length() || 1; d.normalize();
  const ini = desde.clone().addScaledVector(d, rDesde * 0.9), finP = hasta.clone().addScaledVector(d, -rHasta * 0.9);
  const altura = Math.max(0.6, L * 0.35);
  grupo.add(m);
  vuelos.push({ m, ini, finP, altura, t: 0, dur, fin, fundir });
}
function actVuelos(dt) {
  vuelos = vuelos.filter(v => {
    v.t += dt;
    const k = Math.min(1, v.t / v.dur), s = k * k * (3 - 2 * k);
    v.m.position.lerpVectors(v.ini, v.finP, s); v.m.position.y += Math.sin(Math.PI * s) * v.altura;
    if (v.fundir === 'sale') { v.m.material.transparent = true; v.m.material.opacity = 1 - k * k; }
    if (v.fundir === 'entra') { v.m.material.transparent = true; v.m.material.opacity = Math.min(1, k * 3); }
    if (k >= 1) { grupo && grupo.remove(v.m); v.m.children.forEach(c => c.material.dispose()); v.m.material.dispose(); if (v.fin) v.fin(); return false; }
    return true;
  });
}

/* ---------- estructura de Lewis (dibujo plano de lo que hay en el espacio) ---------- */
function lewisSVG() {
  if (!mundo || !mundo.atomos.length || !appRef) return '';
  if (mundo.sucio) mundo._recomponer();
  // dibujo plano: cada átomo reparte a sus vecinos alrededor (como se dibuja en el cuaderno)
  const P = new Map();
  const vecinos = (a) => a.enl.map(e => e.a === a ? e.b : e.a);
  let offX = 0;
  for (const c of mundo.comps) {
    const raiz = c.atomos.slice().sort((x, y) => vecinos(y).length - vecinos(x).length || (x.s === 'H') - (y.s === 'H'))[0];
    const loc = new Map([[raiz, { x: 0, y: 0, ang: null }]]);
    const cola2 = [raiz];
    while (cola2.length) {
      const u = cola2.shift(), pu = loc.get(u);
      const hijos = vecinos(u).filter(v => !loc.has(v));
      const huecos = hijos.length + (pu.ang === null ? 0 : 1);
      hijos.forEach((v, k) => {
        const ang = pu.ang === null ? (k * 2 * Math.PI / huecos) : pu.ang + (k + 1) * 2 * Math.PI / huecos;
        const e = u.enl.find(x => x.a === v || x.b === v);
        const L = e && e.t !== 'cov' ? 74 : 60;
        loc.set(v, { x: pu.x + Math.cos(ang) * L, y: pu.y + Math.sin(ang) * L, ang: ang + Math.PI });
        cola2.push(v);
      });
    }
    const xsC = [...loc.values()].map(q => q.x);
    const mn = Math.min(...xsC), mx = Math.max(...xsC);
    loc.forEach((q, a) => P.set(a, { x: q.x - mn + offX, y: q.y }));
    offX += mx - mn + 90;
  }
  const xs = [...P.values()].map(q => q.x), ys = [...P.values()].map(q => q.y);
  const x0 = Math.min(...xs) - 42, y0 = Math.min(...ys) - 40, W = Math.max(...xs) - x0 + 46, H = Math.max(...ys) - y0 + 40;
  const pt = (a) => { const q = P.get(a); return [q.x - x0, q.y - y0]; };
  let out = '';
  // enlaces covalentes: una línea por par compartido
  mundo.enlaces.forEach(e => {
    if (e.t !== 'cov') return;
    const [x1, y1] = pt(e.a), [x2, y2] = pt(e.b);
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
    const offs = e.o === 1 ? [0] : e.o === 2 ? [-3.5, 3.5] : [-6, 0, 6];
    offs.forEach(o => { out += `<line x1="${x1 + ux * 13 + nx * o}" y1="${y1 + uy * 13 + ny * o}" x2="${x2 - ux * 13 + nx * o}" y2="${y2 - uy * 13 + ny * o}" stroke="#17202E" stroke-width="2.2" stroke-linecap="round"/>`; });
  });
  // átomos, pares libres, electrones sin pareja y cargas
  mundo.atomos.forEach(a => {
    const [x, y] = pt(a);
    const el = mundo.electrones(a);
    const angE = a.enl.filter(e => e.t === 'cov').map(e => { const [bx, by] = pt(e.a === a ? e.b : e.a); return Math.atan2(by - y, bx - x); });
    const cand = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Math.PI / 4).map(t => ({ t, d: angE.length ? Math.min(...angE.map(b => Math.abs(Math.atan2(Math.sin(t - b), Math.cos(t - b))))) : 9 }))
      .sort((p, q) => q.d - p.d || (p.t % (Math.PI / 2)) - (q.t % (Math.PI / 2)));
    const usar = [];
    for (const c of cand) if (usar.every(u => Math.abs(Math.atan2(Math.sin(c.t - u), Math.cos(c.t - u))) > 1.2)) usar.push(c.t);
    for (const c of cand) if (usar.length < 4 && !usar.includes(c.t)) usar.push(c.t);
    const rx = 9 + 6 * a.s.length;
    const puntos = [];
    for (let i = 0; i < el.lp; i++) puntos.push(2);
    for (let i = 0; i < el.libres; i++) puntos.push(1);
    puntos.slice(0, 4).forEach((n, i) => {
      const t = usar[i], cx = x + Math.cos(t) * rx, cy = y + Math.sin(t) * 15, px = -Math.sin(t) * 3.6, py = Math.cos(t) * 3.6;
      const col = n === 1 ? '#C98A00' : '#2B6FE0';
      if (n === 2) out += `<circle cx="${cx + px}" cy="${cy + py}" r="2.3" fill="${col}"/><circle cx="${cx - px}" cy="${cy - py}" r="2.3" fill="${col}"/>`;
      else out += `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${col}"/>`;
    });
    const q = el.q;
    if (q < 0) out += `<path d="M${x - rx - 8} ${y - 21}h-4v42h4M${x + rx + 8} ${y - 21}h4v42h-4" fill="none" stroke="#5B667A" stroke-width="1.6"/>`;
    out += `<ellipse cx="${x}" cy="${y}" rx="${4 + 6 * a.s.length}" ry="11" fill="#FFFFFF"/>`;
    out += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="900" fill="${colorDe(a.s) === '#FFFFFF' ? '#17202E' : '#17202E'}">${a.s}</text>`;
    if (q) out += `<text x="${x + (q < 0 ? rx + 14 : 6 + 5 * a.s.length)}" y="${y - 12}" font-size="12" font-weight="900" fill="${q > 0 ? '#C8323C' : '#1E5AA8'}">${cargaTexto(q)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="lewis-svg" role="img" aria-label="Estructura de Lewis">${out}</svg>`;
}
let lewis3D = false;
function cajaLewis(app) {
  const pd = panelDerecho(app, 'Estructura de Lewis');
  lewis3D = false;
  const sw = interruptor('Transformar la molécula 3D en Lewis', false, (v) => { lewis3D = v; mundo.setRep(v ? 'lewis' : 'kit'); mundo.setVer('electrones', true); });
  pd.cuerpo.append(
    h('div', { class: 'lewis lewis-grande', id: 'lewis' }, h('p', { class: 'suave' }, 'Se dibuja cuando termina la animación.')),
    h('p', { class: 'ptxt suave', html: 'Cada línea es un par de electrones compartido. <span style="color:#2B6FE0">●●</span> pares libres · <span style="color:#C98A00">●</span> electrones sin pareja · [ ] ion.' }),
    sw,
    h('p', { class: 'ptxt suave' }, 'Compare: la estructura de Lewis es un dibujo plano; la molécula 3D muestra cómo se ubican de verdad los átomos.'),
  );
  return null;
}
function verEnlaces() {
  return [interruptor('Tipo de cada enlace', true, (v) => mundo.setVer('rotulos', v), 'Escribe junto a cada enlace si es covalente (polar o apolar) o iónico'),
    interruptor('Fuerza de atracción', true, (v) => mundo.setVer('fuerza', v), 'Nube de electrones que mantiene unidos a los átomos')];
}
function dibujarLewis() {
  const c = document.getElementById('lewis'); if (!c) return;
  c.innerHTML = mar ? '<p class="ptxt">En el <b>enlace metálico</b> no se dibuja una estructura de Lewis: los electrones de valencia no quedan entre dos átomos, sino que se mueven libres por todo el metal.</p>' : lewisSVG();
}

function encuadrarMundo() {
  if (!appRef || !mundo || !mundo.atomos.length) return;
  if (mundo.comps.length === 1) orientarFrente(mundo.comps[0]);
  appRef.encuadrar(mundo.caja(), null, 1.3);
  setTimeout(dibujarLewis, 50);
}
// Gira la molécula para que quede "de frente": su plano principal mirando a la cámara y su eje largo horizontal
function orientarFrente(c) {
  const P = c.atomos.map(a => a.p);
  if (P.length < 2) return;
  const cen = P.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / P.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  P.forEach(p => { const d = [p.x - cen.x, p.y - cen.y, p.z - cen.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; });
  const mul = (M, v) => new THREE.Vector3(M[0][0] * v.x + M[0][1] * v.y + M[0][2] * v.z, M[1][0] * v.x + M[1][1] * v.y + M[1][2] * v.z, M[2][0] * v.x + M[2][1] * v.y + M[2][2] * v.z);
  const potencia = (M, v) => { for (let k = 0; k < 40; k++) { const w = mul(M, v); if (w.lengthSq() < 1e-12) break; v = w.normalize(); } return v; };
  const e1 = potencia(C, new THREE.Vector3(1, 0.3, 0.2));
  const l1 = mul(C, e1).dot(e1);
  const C2 = C.map((f, i) => f.map((x, j) => x - l1 * e1.getComponent(i) * e1.getComponent(j)));
  let e2 = potencia(C2, new THREE.Vector3(0.2, 1, 0.3));
  e2 = e2.sub(e1.clone().multiplyScalar(e2.dot(e1))).normalize();
  if (e2.lengthSq() < 0.5) return;
  const n = new THREE.Vector3().crossVectors(e1, e2);
  const cam = appRef.camera;
  const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), arr = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const atras = new THREE.Vector3().crossVectors(der, arr);
  const src = new THREE.Matrix4().makeBasis(e1, e2, n), dst = new THREE.Matrix4().makeBasis(der, arr, atras);
  const R = dst.multiply(src.transpose());
  const q = new THREE.Quaternion().setFromRotationMatrix(R);
  mundo.rotarComp(c, q, cen);
}

// Construye un compuesto binario a partir de dos elementos (por valencias)
function predecir(a, b) {
  const t = tipoEnlace(a, b);
  if (t.tipo === 'ninguno' || t.tipo === 'metalico') return { t };
  const va = valencia(a), vb = valencia(b);
  if (!va || !vb) return { t };
  if (a === b) return { t, cuenta: { [a]: 2 }, na: 2, nb: 0, orden: va };
  let A = a, B = b, vA = va, vB = vb;
  const l = mcm(vA, vB);
  const na = l / vA, nb = l / vB;
  const cuenta = {}; cuenta[A] = na; cuenta[B] = (cuenta[B] || 0) + nb;
  return { t, cuenta, na, nb, A, B };
}
function construirCompuesto(pr, centro = new THREE.Vector3()) {
  mundo.limpiar(); cola = []; pausa = 0.5; limpiarVuelos(); quitarCampos(); quitarMar();
  const lw = document.getElementById('lewis'); if (lw) lw.innerHTML = '<p class="suave">Se dibuja cuando termina la animación.</p>';
  const { cuenta, na, nb, A, B } = pr;
  if (!cuenta) return false;
  const ionico = pr.t.tipo === 'ionico';
  if (nb === 0) {
    const s = Object.keys(cuenta)[0];
    const x = mundo.agregarAtomo(s, centro.clone().add(new THREE.Vector3(-2.6, 0, 0)));
    const y = mundo.agregarAtomo(s, centro.clone().add(new THREE.Vector3(2.6, 0, 0)));
    const d = (mundo.radio(x) + mundo.radio(y)) * 1.25;
    const pasos = [{ tipo: 'esperar', dur: 0.8 }, { tipo: 'acercar', a: y, b: x, dist: d, dur: 1.6 }];
    for (let i = 0; i < pr.orden; i++) pasos.push({ tipo: 'enlazar', a: x, b: y });
    pasos.push({ tipo: 'esperar', dur: 0.6 }, { tipo: 'fn', f: encuadrarMundo });
    encolar(pasos);
    return true;
  }
  let central, lig, nLig;
  if (na === 1) { central = A; lig = B; nLig = nb; } else if (nb === 1) { central = B; lig = A; nLig = na; } else central = null;
  const semillas = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  if (central) {
    const c = mundo.agregarAtomo(central, centro.clone());
    const L = [];
    for (let i = 0; i < nLig; i++) L.push(mundo.agregarAtomo(lig, centro.clone().add(new THREE.Vector3(...semillas[i]).multiplyScalar(3.6))));
    const pasos = [{ tipo: 'esperar', dur: 0.8 }];
    const orden = ionico ? 1 : valencia(lig);
    L.forEach(x => {
      pasos.push({ tipo: 'acercar', a: x, b: c, dist: (mundo.radio(x) + mundo.radio(c)) * 1.3, dur: 1.25 });
      for (let i = 0; i < (ionico ? valencia(lig) : orden); i++) pasos.push({ tipo: 'enlazar', a: c, b: x });
    });
    pasos.push({ tipo: 'esperar', dur: 0.8 }, { tipo: 'fn', f: encuadrarMundo });
    encolar(pasos);
    return true;
  }
  if (!ionico) return false;
  // iónico con varios de cada uno (ej. Al2O3): reparto de electrones
  const cat = esMetal(A) ? A : B, an = cat === A ? B : A;
  const nCat = cuenta[cat], nAn = cuenta[an];
  const C = [], X = [];
  for (let i = 0; i < nCat; i++) C.push(mundo.agregarAtomo(cat, centro.clone().add(new THREE.Vector3((i - (nCat - 1) / 2) * 3, 1.8, 0))));
  for (let i = 0; i < nAn; i++) X.push(mundo.agregarAtomo(an, centro.clone().add(new THREE.Vector3((i - (nAn - 1) / 2) * 3, -1.8, 0))));
  const pasos = [{ tipo: 'esperar', dur: 0.8 }];
  const resto = new Map(X.map(x => [x, valencia(an)]));
  C.forEach(c => {
    for (let k = 0; k < valencia(cat); k++) {
      const x = [...resto.entries()].filter(([, v]) => v > 0).sort((p, q) => q[1] - p[1])[0];
      if (!x) break;
      pasos.push({ tipo: 'enlazar', a: c, b: x[0], colocar: false, avisar: k === 0 });
      resto.set(x[0], x[1] - 1);
    }
  });
  pasos.push({ tipo: 'esperar', dur: 1.2 }, { tipo: 'fn', f: encuadrarMundo });
  encolar(pasos);
  return true;
}


// Arma en el espacio un compuesto planificado (de 3 o 4 elementos), átomo por átomo
function construirPlan(plan) {
  mundo.limpiar(); cola = []; limpiarVuelos(); quitarCampos(); quitarMar();
  const lw = document.getElementById('lewis'); if (lw) lw.innerHTML = '<p class="suave">Se dibuja cuando termina la animación.</p>';
  pausa = plan.at.length > 8 ? 0.15 : 0.3;
  const n = plan.at.length;
  const A = plan.at.map((s, i) => {
    const ang = (i / n) * Math.PI * 2 + 0.3, r = i === 0 ? 0 : 4.2 + (i % 2) * 1.2;
    return mundo.agregarAtomo(s, new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r * 0.75, (i % 3 - 1) * 0.8));
  });
  const pasos = [{ tipo: 'esperar', dur: 0.6 }];
  ordenConstruccion(plan).forEach(({ ancla, nuevo, o, t, nuevoAtomo }) => {
    const a = A[ancla], b = A[nuevo];
    if (nuevoAtomo) pasos.push({ tipo: 'acercar', a: b, b: a, dist: (mundo.radio(a) + mundo.radio(b)) * 1.35, dur: n > 8 ? 0.45 : 0.8 });
    for (let k = 0; k < o; k++) pasos.push({ tipo: 'enlazar', a, b, colocar: nuevoAtomo && k === 0, avisar: false });
  });
  pasos.push({ tipo: 'fn', f: () => acomodarIones(plan, A) }, { tipo: 'esperar', dur: 0.6 }, { tipo: 'fn', f: encuadrarMundo });
  encolar(pasos);
}
// Cada ion metálico se ubica frente a los átomos que recibieron sus electrones, sin encimarse
function acomodarIones(plan, A) {
  if (plan.tipo !== 'ionico' || plan.at.filter(s => s === plan.central).length !== 1) return; // con varios grupos ya quedan alrededor del metal
  const noMet = A.filter(a => a.s !== plan.metal);
  const cen = noMet.reduce((v, a) => v.add(a.p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, noMet.length));
  A.forEach((m, i) => {
    if (m.s !== plan.metal) return;
    const rec = plan.en.filter(e => e[3] === 'ion' && (e[0] === i || e[1] === i)).map(e => A[e[0] === i ? e[1] : e[0]]);
    if (!rec.length) return;
    const prom = rec.reduce((v, a) => v.add(a.p), new THREE.Vector3()).multiplyScalar(1 / rec.length);
    let dir = prom.clone().sub(cen);
    if (dir.lengthSq() < 1e-3) dir.set(0, 1, 0);
    dir.normalize();
    const d = radioIon(m.s) + radioIon(rec[0].s) + 0.25;
    const lejos = rec.reduce((mx, a) => Math.max(mx, a.p.distanceTo(prom)), 0);
    m.p.copy(prom).addScaledVector(dir, Math.sqrt(Math.max(0.01, d * d - lejos * lejos)) + 0.1);
    m.dom = null;
  });
  mundo.sucio = true;
}

/* ---------- ¿Qué enlace se forma? ---------- */
const EJ_VARIOS = [
  [['Na', 'Cl'], 'NaCl'], [['H', 'O'], 'H₂O'], [['C', 'O'], 'CO₂'], [['Na', 'O', 'H'], 'NaOH'], [['Ca', 'O', 'H'], 'Ca(OH)₂'],
  [['Ca', 'C', 'O'], 'CaCO₃'], [['Na', 'Cl', 'O'], 'NaClO (cloro)'], [['C', 'H', 'O'], 'Metanol'], [['C', 'Cl', 'F'], 'Freón'], [['C', 'H', 'O', 'N'], 'C, H, O y N'],
];
function barraDEN(d) {
  if (d == null) return '';
  const x = Math.min(3.3, d) / 3.3 * 240 + 10;
  return `<svg viewBox="0 0 260 56" class="den"><rect x="10" y="14" width="${0.4 / 3.3 * 240}" height="14" fill="#BFE6C6"/><rect x="${10 + 0.4 / 3.3 * 240}" y="14" width="${1.3 / 3.3 * 240}" height="14" fill="#FFE6A6"/><rect x="${10 + 1.7 / 3.3 * 240}" y="14" width="${1.6 / 3.3 * 240}" height="14" fill="#FFC2B3"/><line x1="${x}" x2="${x}" y1="6" y2="36" stroke="#17202E" stroke-width="3"/><text x="10" y="50" font-size="10" fill="#586378">0</text><text x="${10 + 0.4 / 3.3 * 240 - 6}" y="50" font-size="10" fill="#586378">0,4</text><text x="${10 + 1.7 / 3.3 * 240 - 6}" y="50" font-size="10" fill="#586378">1,7</text><text x="242" y="50" font-size="10" fill="#586378">3,3</text></svg>`;
}
function prediccion(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, electrones: true, polaridad: true, auto: true, rotulos: true, fuerza: true } });
  est = { lista: ['Na', 'Cl'] };
  const res = h('div', { class: 'psec' });
  const elegidos = h('div', { class: 'chips' });
  let paleta = null;
  const dibujar = () => {
    const L = est.lista;
    elegidos.innerHTML = '';
    L.forEach(s => elegidos.append(h('button', { class: 'chip sel', title: 'Quitar', onclick: () => { est.lista.splice(est.lista.indexOf(s), 1); paleta.poner(est.lista); dibujar(); } }, `${EL[s].n} ✕`)));
    res.innerHTML = '';
    mundo.limpiar(); cola = []; quitarCampos(); quitarMar();
    if (L.length < 2) {
      res.append(h('p', { class: 'ptxt suave' }, L.length ? 'Elija al menos otro elemento.' : 'Elija de 2 a 4 elementos en la tabla.'));
      L.forEach((s, i) => mundo.agregarAtomo(s, new THREE.Vector3(0, 0, 0)));
      return;
    }
    if (L.length === 2) {
      const [a, b] = L;
      const pr = predecir(a, b);
      const t = pr.t;
      const f = pr.cuenta ? formulaTexto(pr.cuenta) : null;
      const nom = f ? nombreDe(f, 2) : null;
      res.append(h('div', { class: 'resultado t-' + t.tipo },
        h('b', {}, t.texto),
        h('p', { html: t.detalle }),
        h('dl', { class: 'fl', html: `<dt>${EL[a].n}</dt><dd>${EL[a].serie} · electronegatividad ${EL[a].en != null ? num(EL[a].en) : '—'}</dd><dt>${EL[b].n}</dt><dd>${EL[b].serie} · electronegatividad ${EL[b].en != null ? num(EL[b].en) : '—'}</dd>${t.d != null ? `<dt>Diferencia</dt><dd>${num(t.d)}</dd>` : ''}${f ? `<dt>Fórmula esperada</dt><dd>${formulaHTML(f)}${nom ? ' · ' + nom : ''}</dd>` : ''}` }),
        h('div', { html: barraDEN(t.d) }),
        h('div', { html: t.tipo === 'metalico' ? `<p class="vida"><b>En la vida real:</b> ${a === b ? `${EL[a].n} metálico: brilla, conduce la electricidad y se puede doblar.` : ALEACIONES[[a, b].sort().join('|')] || 'Una aleación: metales mezclados y unidos por enlace metálico, como el acero o el bronce.'}</p>` : vidaHTML(f) })));
      if (t.tipo === 'metalico') { construirMetal(a, b); setTimeout(encuadrarMundo, 60); return; }
      if (pr.cuenta) {
        const ok = construirCompuesto(pr);
        if (!ok) res.append(h('p', { class: 'ptxt suave' }, 'Esta combinación forma una estructura más compleja que no se arma automáticamente.'));
      } else { mundo.agregarAtomo(a, new THREE.Vector3(-2, 0, 0)); mundo.agregarAtomo(b, new THREE.Vector3(2, 0, 0)); }
      return;
    }
    // 3 o 4 elementos: tipo de enlace de cada par y el compuesto que se arma
    const pares = [];
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) pares.push([L[i], L[k], tipoEnlace(L[i], L[k])]);
    res.append(seccion('Enlace entre cada par', h('div', { class: 'tabla-env', html: `<table class="tablita"><thead><tr><th>Par</th><th>Diferencia</th><th>Enlace</th></tr></thead><tbody>${pares.map(([a, b, t]) => `<tr><td>${a} y ${b}</td><td>${t.d != null ? num(t.d) : '—'}</td><td>${t.texto}</td></tr>`).join('')}</tbody></table>` })));
    const plan = planCompuesto(L);
    if (!plan.ok) {
      res.append(h('div', { class: 'resultado t-metalico' }, h('b', {}, 'No se arma un compuesto'), h('p', { html: plan.msg })));
      L.forEach((s, i) => mundo.agregarAtomo(s, new THREE.Vector3((i - (L.length - 1) / 2) * 3, 0, 0)));
      return;
    }
    const nombre = plan.nombre || `Compuesto de ${L.map(s => EL[s].n.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1')}`;
    res.append(h('div', { class: 'resultado t-' + (plan.tipo === 'ionico' ? 'ionico' : 'polar') },
      h('b', { html: `${plan.formulaVis} · ${nombre}` }),
      h('p', { html: plan.explica }),
      h('p', { class: 'suave', html: plan.tipo === 'ionico' ? 'Tiene enlaces covalentes dentro del grupo de no metales y un enlace iónico con el metal. Cada enlace lleva su rótulo en la molécula.' : 'Todos sus enlaces son covalentes: los átomos comparten electrones. Cada enlace lleva su rótulo en la molécula.' }),
      h('div', { html: vidaHTML(plan.formula) })));
    construirPlan(plan);
  };
  paleta = paletaElementos(() => dibujar(), { multi: true, lista: est.lista, max: 4 });
  app.panel.append(
    texto('Elija <b>de 2 a 4 elementos</b>. El tipo de enlace se predice por su ubicación en la tabla (metal o no metal) y por la diferencia de electronegatividad. Con 3 o 4 elementos se arma un compuesto que cumple la regla del octeto.'),
    seccion('Elementos elegidos', elegidos, paleta, texto('Toque un elemento para agregarlo y tóquelo de nuevo para quitarlo.', 'suave')),
    seccion('Ejemplos', h('div', { class: 'chips' }, ...EJ_VARIOS.map(([L, t]) => h('button', { class: 'chip', onclick: () => { est.lista.splice(0, est.lista.length, ...L); paleta.poner(est.lista); dibujar(); } }, t)))),
    res,
    h('div', { class: 'acciones' }, boton('Repetir la animación', () => dibujar())),
    seccion('Ver', ...verEnlaces()),
    texto('Los límites 0,4 y 1,7 son una guía escolar: hay excepciones, como el fluoruro de hidrógeno (HF), que es covalente polar aunque su diferencia supera 1,7.', 'suave'),
  );
  cajaLewis(app);
  dibujar();
  vista(app, new THREE.Vector3(0, 0, 0), 14);
}

/* ---------- Covalente e iónico ---------- */
const EJ_COV = [['H', 'H', 'H₂: enlace simple apolar'], ['Cl', 'Cl', 'Cl₂: enlace simple apolar'], ['O', 'O', 'O₂: enlace doble'], ['N', 'N', 'N₂: enlace triple'], ['H', 'Cl', 'HCl: enlace polar'], ['H', 'O', 'H₂O: dos enlaces polares'], ['H', 'N', 'NH₃: tres enlaces polares'], ['H', 'C', 'CH₄: cuatro enlaces']];
const EJ_ION = [['Na', 'Cl', 'Cloruro de sodio'], ['K', 'Br', 'Bromuro de potasio'], ['Mg', 'O', 'Óxido de magnesio'], ['Ca', 'Cl', 'Cloruro de calcio'], ['Na', 'O', 'Óxido de sodio'], ['Al', 'O', 'Óxido de aluminio']];

// Fila de chips donde el elegido queda marcado
function chipsElegir(items, etiqueta, alElegir, inicial = 0) {
  const cont = h('div', { class: 'chips' });
  const bs = items.map((x, i) => h('button', { class: 'chip' + (i === inicial ? ' activo' : ''), onclick: () => { bs.forEach(b => b.classList.toggle('activo', b === bs[i])); alElegir(x, i); } }, etiqueta(x)));
  cont.append(...bs);
  return cont;
}

function covalente(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, electrones: true, polaridad: false, auto: true, rotulos: true, fuerza: true } });
  const nota = h('div', { class: 'resultado' });
  let actual = EJ_COV[5];
  const ir = (x) => {
    actual = x;
    const [a, b, t] = x;
    const pr = predecir(a, b);
    construirCompuesto(pr);
    const tp = tipoEnlace(a, b);
    const f = pr.cuenta ? formulaTexto(pr.cuenta) : '';
    nota.innerHTML = `<b>${formulaHTML(f)} · ${t.split(': ')[1]}</b><p>${a === b ? `Dos átomos iguales: comparten los electrones de forma pareja (apolar).` : `Diferencia de electronegatividad ${num(tp.d)}: ${tp.tipo === 'polar' ? `el ${EL[b === 'H' ? a : (EL[a].en > EL[b].en ? a : b)].n.toLowerCase()} atrae más los electrones compartidos (polar).` : 'se comparten casi de forma pareja (apolar).'}`} Cada línea entre átomos es un par de electrones compartido.</p>${vidaHTML(f)}`;
  };
  app.panel.append(
    texto('En el enlace covalente dos no metales <b>comparten</b> pares de electrones. Cada par compartido es un enlace: simple (1 par), doble (2) o triple (3). Elija un ejemplo y mire cómo se acercan los átomos.'),
    seccion('Ejemplos', chipsElegir(EJ_COV, x => x[2].split(':')[0], ir, 5)),
    nota,
    h('div', { class: 'acciones' }, boton('Repetir la animación', () => ir(actual), 'primario')),
    seccion('Ver', ...verEnlaces(), interruptor('Polaridad (δ+ y δ−)', false, (v) => mundo.setVer('polaridad', v)), interruptor('Electrones de valencia', true, (v) => mundo.setVer('electrones', v))),
    lista(['<b>Apolar</b>: átomos iguales o de electronegatividad parecida comparten los electrones de forma pareja.', '<b>Polar</b>: el átomo más electronegativo atrae más el par compartido y queda con carga parcial negativa (δ−).']),
  );
  cajaLewis(app);
  ir(actual);
  vista(app, new THREE.Vector3(0, 0, 0), 12);
}

function ionico(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, electrones: true, auto: true, rotulos: true, fuerza: true } });
  est = { par: EJ_ION[0] };
  const nota = h('div', { class: 'resultado t-ionico' });
  const btnRed = boton('Ver su red cristalina', () => {
    const [c, a] = est.par;
    mundo.limpiar(); cola = [];
    const vc = valencia(c), va = valencia(a);
    if (vc === va) redIonica(mundo, new THREE.Vector3(), c, a, vc, 3);
    else { redIonica(mundo, new THREE.Vector3(), 'Na', 'Cl', 1, 3); aviso(`La red del ${est.par[2].toLowerCase()} tiene otra proporción de iones; como ejemplo se muestra la del cloruro de sodio.`, 'info'); }
    mundo.setRep('compacto');
    encuadrarMundo();
    aviso('En el cristal no hay moléculas: cada ion queda rodeado por iones de carga opuesta.', 'ok');
  });
  const ir = (x) => {
    est.par = x;
    mundo.setRep(lewis3D ? 'lewis' : 'kit');
    const pr = predecir(x[0], x[1]);
    construirCompuesto(pr);
    const f = formulaTexto(pr.cuenta);
    const vc = valencia(x[0]), va = valencia(x[1]);
    const nc = pr.cuenta[x[0]], na = pr.cuenta[x[1]];
    nota.innerHTML = `<b>${x[2]} (${formulaHTML(f)})</b><p>Cada ${EL[x[0]].n.toLowerCase()} cede ${vc} ${vc > 1 ? 'electrones' : 'electrón'} y queda como <b>${x[0]}${cargaTexto(vc)}</b>; cada ${EL[x[1]].n.toLowerCase()} recibe ${va} y queda como <b>${x[1]}${cargaTexto(-va)}</b>.</p><p>Cargas: ${nc} × (+${vc}) + ${na} × (−${va}) = 0, por eso la fórmula es ${formulaHTML(f)}.</p>${vidaHTML(f)}`;
  };
  app.panel.append(
    texto('En el enlace iónico un <b>metal cede</b> electrones a un <b>no metal</b>. Se forman iones de carga opuesta que se atraen. Observe cómo cambia el tamaño: el catión se achica y el anión crece.'),
    seccion('Ejemplos', chipsElegir(EJ_ION, x => x[2], ir, 0)),
    nota,
    h('div', { class: 'acciones' }, boton('Repetir la animación', () => ir(est.par), 'primario'), btnRed),
    seccion('Ver', ...verEnlaces()),
    texto('Los compuestos iónicos forman cristales sólidos con puntos de fusión altos. Disueltos en agua o fundidos conducen la electricidad.', 'suave'),
  );
  cajaLewis(app);
  ir(EJ_ION[0]);
  vista(app, new THREE.Vector3(0, 0, 0), 12);
}

/* ---------- Metálico ---------- */
const METALES = { Na: { tipo: 'bcc', e: 1, r: 1.0 }, Cu: { tipo: 'fcc', e: 1, r: 0.9 }, Al: { tipo: 'fcc', e: 3, r: 0.85 }, Fe: { tipo: 'bcc', e: 2, r: 0.9 } };
const PASO_M = 2.1;
function metalico(app, s = 'Na') {
  const pila = est.pila || false, ui = est.ui;
  if (grupo.userData.met) liberarGrupo(app, grupo.userData.met);
  const g = new THREE.Group(); grupo.add(g); grupo.userData.met = g;
  est = { s, pila, ui, golpe: null, cat: [], el: [], corrida: 0 };
  const nx = 5, ny = 3, nz = 3;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const m = new THREE.Mesh(GEO.esfera, matElemento(s));
    m.scale.setScalar(METALES[s].r * 0.62);
    m.position.set((i - (nx - 1) / 2) * PASO_M, (j - (ny - 1) / 2) * PASO_M, (k - (nz - 1) / 2) * PASO_M);
    m.userData.base = m.position.clone(); m.userData.orig = m.position.clone(); m.userData.capa = j;
    g.add(m); est.cat.push(m);
    if ((i + j + k) % 4 === 0) { const t = spriteTexto(`${s}${cargaTexto(METALES[s].e)}`, 0.42, { color: '#FFFFFF', contorno: 'rgba(20,28,42,0.8)', tam: 64 }); m.add(t); t.position.z = 1.05; t.scale.multiplyScalar(1 / (METALES[s].r * 0.62)); }
  }
  const n = Math.min(160, est.cat.length * METALES[s].e);
  est.caja = new THREE.Vector3(nx * PASO_M / 2, ny * PASO_M / 2, nz * PASO_M / 2);
  const inst = new THREE.InstancedMesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.7 }), n);
  g.add(inst); est.inst = inst;
  for (let i = 0; i < n; i++) est.el.push({ p: new THREE.Vector3(rnd(-1, 1) * est.caja.x, rnd(-1, 1) * est.caja.y, rnd(-1, 1) * est.caja.z), v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(2.5) });
  // pila: dos placas, cables y una ampolleta que se enciende con la corriente
  const placaA = propiaM(new THREE.BoxGeometry(0.25, 7, 7), matColor('#2A2F3A')); placaA.position.x = -est.caja.x - 1.1;
  const placaB = propiaM(new THREE.BoxGeometry(0.25, 7, 7), matColor('#E5484D')); placaB.position.x = est.caja.x + 1.1;
  const tA = spriteTexto('Polo −', 0.45, { color: '#17202E', fondo: '#FFFFFF', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false }); tA.position.set(placaA.position.x, 4.3, 0);
  const tB = spriteTexto('Polo +', 0.45, { color: '#17202E', fondo: '#FFFFFF', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false }); tB.position.set(placaB.position.x, 4.3, 0);
  const cable = propiaM(new THREE.TorusGeometry(est.caja.x + 1.1, 0.06, 6, 60, Math.PI), matColor('#5B667A')); cable.position.y = 3.5;
  const amp = new THREE.Mesh(GEO.esfera, new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFC83D', emissiveIntensity: 0 })); amp.scale.setScalar(0.55); amp.position.set(0, 3.5 + est.caja.x + 1.1, 0);
  const flecha = spriteTexto('e⁻  →  →  →', 0.5, { color: '#2B6FE0', contorno: '#FFFFFF', tam: 56, peso: 900, depthTest: false }); flecha.position.set(0, -est.caja.y - 1.0, 0);
  g.add(placaA, placaB, tA, tB, cable, amp, flecha);
  est.amp = amp;
  est.pilaObj = [placaA, placaB, tA, tB, cable, amp, flecha];
  est.pilaObj.forEach(o => { o.visible = pila; });
  // martillo
  const mart = crearMartillo();
  mart.position.set(-est.caja.x + 0.5, est.caja.y + 6, 0);
  g.add(mart); est.mart = mart;
  // (al cambiar de metal, la línea de estado se mantiene)
}
function propiaM(geo, mat) { const m = new THREE.Mesh(geo, mat); m.userData.soloGeo = true; return m; }
function panelMetalico(app) {
  const estado = notaEstado();
  const sw = interruptor('Conectar a una pila', false, (v) => {
    est.pila = v; est.pilaObj.forEach(o => { o.visible = v; });
    aviso(v ? 'Los electrones libres avanzan desde el polo − hacia el polo +: eso es la corriente eléctrica. La ampolleta se enciende.' : 'Sin pila, los electrones se mueven al azar y la ampolleta se apaga.', 'info');
  });
  const golpear = () => {
    if (est.golpe) return;
    if (est.corrida >= 2) { aviso('La capa ya se deslizó bastante. Use “Ordenar de nuevo” para volver a empezar.', 'info'); return; }
    est.golpe = { t: 0 };
  };
  const ordenar = () => { est.golpe = null; est.corrida = 0; est.mart.visible = false; est.cat.forEach(m => { m.userData.base.copy(m.userData.orig); }); aviso('Los iones volvieron a su lugar.', 'info'); };
  est.ui = { estado };
  destinoAvisos(estado);
  app.panel.append(
    texto('En los metales, cada átomo cede sus electrones de valencia. Quedan iones positivos ordenados en una red, rodeados por un <b>mar de electrones</b> que se mueven con libertad.'),
    seccion('Metal', segmentado(Object.keys(METALES).map(s => [s, EL[s].n]), est.s, (v) => { metalico(app, v); aviso(`${EL[v].n}: cada átomo aporta ${METALES[v].e} ${METALES[v].e > 1 ? 'electrones' : 'electrón'} al mar de electrones.`, 'info'); })),
    seccion('Experimentos', sw,
      h('div', { class: 'acciones' }, boton('Golpear el metal', golpear, 'primario'), boton('Ordenar de nuevo', ordenar)), estado),
    lista(['<b>Conducen</b> la electricidad y el calor gracias a los electrones libres.', '<b>Brillan</b> porque esos electrones reflejan la luz.', 'Son <b>maleables</b> (se hacen láminas) y <b>dúctiles</b> (se hacen hilos): las capas se deslizan sin romperse.']),
  );
}
function actMetalico(dt, t) {
  const c = est.caja;
  if (!c) return;
  est.el.forEach((e, i) => {
    e.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 6)).clampLength(0, 3);
    const deriva = est.pila ? 2.2 : 0;
    e.p.addScaledVector(e.v, dt); e.p.x += deriva * dt;
    if (e.p.x > c.x) { if (est.pila) e.p.x = -c.x; else { e.p.x = c.x; e.v.x *= -1; } }
    if (e.p.x < -c.x) { e.p.x = -c.x; e.v.x = Math.abs(e.v.x); }
    for (const k of ['y', 'z']) if (Math.abs(e.p[k]) > c[k]) { e.p[k] = Math.sign(e.p[k]) * c[k]; e.v[k] *= -1; }
    _m.compose(e.p, _q, _sv.setScalar(0.12));
    est.inst.setMatrixAt(i, _m);
  });
  est.inst.instanceMatrix.needsUpdate = true;
  if (est.amp) est.amp.material.emissiveIntensity += ((est.pila ? 1.6 + Math.sin(t * 9) * 0.15 : 0) - est.amp.material.emissiveIntensity) * Math.min(1, dt * 5);
  if (est.golpe) {
    // 1) baja el martillo, 2) golpea y la capa de arriba se desliza, 3) el martillo sube
    const G = est.golpe; G.t += dt;
    const M = est.mart; M.visible = true;
    const topY = c.y + 0.9, alto = c.y + 6;
    if (G.t < 0.45) M.position.y = alto - (alto - topY) * (G.t / 0.45) ** 2;
    else if (G.t < 1.65) {
      if (!G.aviso) { G.aviso = true; aviso('¡Golpe! La capa de arriba se desliza, pero el mar de electrones mantiene unidos a los iones: el metal se deforma sin romperse (maleabilidad).', 'ok'); }
      const k = (G.t - 0.45) / 1.2, s2 = k * k * (3 - 2 * k);
      M.position.y = topY;
      est.cat.forEach(m => { if (m.userData.capa === 2) m.position.x = m.userData.base.x + s2 * PASO_M; });
    } else if (G.t < 2.2) M.position.y = topY + (alto - topY) * ((G.t - 1.65) / 0.55);
    else {
      est.cat.forEach(m => { if (m.userData.capa === 2) m.userData.base.x += PASO_M; });
      M.visible = false; est.golpe = null; est.corrida++;
      if (est.ui) aviso(`La capa de arriba se desplazó ${est.corrida} ${est.corrida > 1 ? 'posiciones' : 'posición'} y el metal sigue unido: es maleable.`, 'ok');
    }
    if (est.golpe && G.t >= 0.45 && G.t < 1.65) return;
  }
  est.cat.forEach(m => { m.position.copy(m.userData.base).add(new THREE.Vector3(Math.sin(t * 7 + m.id), Math.cos(t * 6 + m.id * 2), Math.sin(t * 5 + m.id * 3)).multiplyScalar(0.03)); });
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sv = new THREE.Vector3();

/* ---------- Redes ---------- */
const REDES = {
  nacl: { n: 'Cloruro de sodio', f: (m) => { redIonica(m, new THREE.Vector3(), 'Na', 'Cl', 1, 3); m.setRep('compacto'); }, t: 'Red iónica. Cada Na⁺ está rodeado por 6 Cl⁻ y cada Cl⁻ por 6 Na⁺. Es dura y quebradiza, y funde a 801 °C.' },
  diamante: { n: 'Diamante', f: (m) => { redDiamante(m, new THREE.Vector3(), 2); m.setRep('kit'); }, t: 'Red covalente. Cada carbono forma 4 enlaces en forma de tetraedro. Por eso es el material natural más duro.' },
  grafito: { n: 'Grafito', f: (m) => { redGrafito(m, new THREE.Vector3()); m.setRep('kit'); }, t: 'También es carbono puro, pero en capas de hexágonos. Las capas se deslizan entre sí: por eso el grafito de los lápices deja marca en el papel.' },
  cobre: { n: 'Cobre', f: (m) => { redMetal(m, new THREE.Vector3(), 'Cu', 'fcc', 3); m.setRep('compacto'); }, t: 'Red metálica: los átomos se ordenan muy juntos (cúbica centrada en las caras). Los electrones libres no se dibujan aquí; véalos en Enlace metálico.' },
};
function crearMartillo() {
  const mango = propiaM(new THREE.CylinderGeometry(0.18, 0.18, 4, 12), matColor('#9A6B3F'));
  const cabeza = propiaM(new THREE.BoxGeometry(2.6, 1.1, 1.3), matColor('#59606E'));
  const mart = new THREE.Group(); mango.position.y = 2.4; mart.add(mango, cabeza);
  mart.visible = false;
  return mart;
}
const RES_GOLPE = {
  nacl: ['Se quebró', 'Al deslizarse la capa, quedan enfrentados iones de igual carga (Na⁺ con Na⁺ y Cl⁻ con Cl⁻). Se repelen y el cristal se rompe: los sólidos iónicos son <b>duros pero quebradizos</b>.'],
  cobre: ['Se deformó sin romperse', 'La capa se desliza y los iones siguen rodeados por el mar de electrones: el metal es <b>maleable</b>.'],
  grafito: ['Las capas se deslizaron', 'Entre capa y capa las fuerzas son débiles: se deslizan con facilidad. Por eso el grafito es blando y el lápiz deja marca.'],
  diamante: ['Resistió el golpe', 'Cada carbono está unido a otros 4 con enlaces covalentes fuertes en todas las direcciones: nada se desliza. Es el material natural más duro.'],
};
function golpearRed() {
  if (est.golpeR || !mundo.atomos.length) return;
  if (est.roto) { aviso('Primero presione “Rearmar el cristal”.', 'info'); return; }
  const maxY = Math.max(...mundo.atomos.map(a => a.p.y));
  const capa = mundo.atomos.filter(a => a.p.y > maxY - 0.45);
  const resto = mundo.atomos.filter(a => !capa.includes(a));
  let nn = Infinity;
  capa.forEach(a => capa.forEach(b => { if (a !== b) nn = Math.min(nn, a.p.distanceTo(b.p)); }));
  const caja = mundo.caja(), cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2;
  if (!est.mart) { est.mart = crearMartillo(); grupo.add(est.mart); }
  est.mart.position.set(cx, maxY + 7, cz);
  const desl = est.red === 'grafito' ? 1.6 : est.red === 'diamante' ? 0 : (isFinite(nn) ? nn : 2);
  est.golpeR = { t: 0, capa, resto, base: new Map(mundo.atomos.map(a => [a, a.p.clone()])), desl, maxY, dir: new Map(capa.map(a => [a, new THREE.Vector3(rnd(-1, 1), 0.6 + Math.random(), rnd(-1, 1)).normalize()])) };
}
function actGolpeRed(dt) {
  const G = est.golpeR; if (!G) return;
  G.t += dt;
  const M = est.mart, top = G.maxY + 1.2, alto = G.maxY + 7;
  M.visible = true;
  const mover = (a, v) => { a.p.copy(v); a.dom = null; };
  if (G.t < 0.45) { M.position.y = alto - (alto - top) * (G.t / 0.45) ** 2; return; }
  if (est.red === 'diamante') {
    if (G.t < 1.2) { M.position.y = top + Math.sin(G.t * 40) * 0.05; mundo.atomos.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(Math.sin(G.t * 60 + a.p.x) * 0.04, 0, 0)))); return; }
    mundo.atomos.forEach(a => mover(a, G.base.get(a)));
  } else if (G.t < 1.45) {
    if (!G.av) { G.av = true; if (est.red === 'nacl') aviso('La capa de arriba se desliza…', 'info', 1500); }
    const k = (G.t - 0.45), s2 = k * k * (3 - 2 * k);
    M.position.y = top;
    G.capa.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(s2 * G.desl, 0, 0))));
    return;
  } else if (est.red === 'nacl' && G.t < 2.9) {
    if (!G.rotos) {
      G.rotos = true;
      [...mundo.enlaces].forEach(e => { if (G.capa.includes(e.a) !== G.capa.includes(e.b)) mundo.quitarEnlace(e); });
      aviso('¡Cargas iguales enfrentadas! Se repelen y el cristal se quiebra.', 'alerta', 3500);
    }
    const k = Math.min(1, (G.t - 1.45) / 1.4), s2 = k * k;
    G.capa.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(G.desl, 0, 0)).addScaledVector(G.dir.get(a), s2 * 3.2)));
    M.position.y = top + s2 * 4;
    return;
  }
  // el martillo sube y se muestra el resultado
  const k = Math.min(1, (G.t - (est.red === 'diamante' ? 1.2 : est.red === 'nacl' ? 2.9 : 1.45)) / 0.5);
  M.position.y = top + (alto - top) * k;
  if (k >= 1) {
    M.visible = false;
    est.golpeR = null; est.roto = true;
    const [t, d] = RES_GOLPE[est.red];
    est.ui.res.innerHTML = `<b>${t}</b><p>${d}</p>`; est.ui.res.hidden = false;
  }
}
function redes(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: false, auto: false } });
  app.controls.autoRotate = true; app.controls.autoRotateSpeed = 0.8;
  const nota = h('div', { class: 'resultado' });
  const res = h('div', { class: 'resultado t-ionico', hidden: true });
  est.ui = { res };
  const rep = segmentado([['kit', 'Esferas y varillas'], ['compacto', 'Compacto']], 'compacto', (v) => mundo.setRep(v));
  const ir = (k) => {
    est.red = k; est.golpeR = null; est.roto = false; res.hidden = true;
    if (est.mart) est.mart.visible = false;
    mundo.limpiar(); REDES[k].f(mundo);
    rep.poner(mundo.rep || (k === 'diamante' || k === 'grafito' ? 'kit' : 'compacto'));
    nota.innerHTML = `<b>${REDES[k].n}</b><p>${REDES[k].t}</p><p class="suave">${mundo.atomos.length} partículas en este trozo de cristal.</p>`;
    app.encuadrar(mundo.caja(), null, 1.25);
  };
  app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  app.barra.append(app.interaccion.barraHerramientas());
  app.panel.append(
    texto('Muchos sólidos no están formados por moléculas sueltas, sino por <b>redes</b> de partículas que se repiten en las tres direcciones.'),
    seccion('Redes', chipsElegir(Object.keys(REDES), k => REDES[k].n, ir, 0)),
    nota,
    seccion('Experimento: golpear el cristal', texto('Golpee cada red y compare qué pasa: ¿se quiebra, se deforma o resiste?', 'suave'),
      h('div', { class: 'acciones' }, boton('Golpear el cristal', golpearRed, 'primario'), boton('Rearmar el cristal', () => ir(est.red))), res),
    seccion('Ver', rep, interruptor('Símbolos', false, (v) => mundo.setVer('simbolos', v)), interruptor('Girar sola', true, (v) => { app.controls.autoRotate = v; })),
    texto('Use la herramienta Medir para comparar distancias entre partículas vecinas. Toque una partícula para ver su ficha.', 'suave'),
  );
  ir('nacl');
}

/* ---------- control ---------- */
function entrarSub(app, s) {
  appRef = app;
  sub = s; cola = []; est = {};
  grupo = new THREE.Group(); app.scene.add(grupo);
  if (s === 'formacion') formacion.entrar(app);
  else if (s === 'octeto') est.oct = octeto(app, grupo);
  else if (s === 'prediccion') prediccion(app);
  else if (s === 'covalente') covalente(app);
  else if (s === 'ionico') ionico(app);
  else if (s === 'metalico') { metalico(app); panelMetalico(app); vista(app, new THREE.Vector3(0, 1.2, 0), 26, new THREE.Vector3(0.3, 0.25, 1)); }
  else if (s === 'redes') redes(app);
  else if (s === 'propiedades') est.esc = escenaCompuestos(app, grupo);
  if (mundo && s !== 'redes') {
    app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  }
}

export const enlace = {
  ...reenviarEscena(() => est.esc),
  alTocar(app, ray, e) { if (est.esc && est.esc.alTocar) est.esc.alTocar(ray, e); },
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) {
    app.controls.autoRotate = false;
    if (sub === 'formacion') formacion.salir(app);
    if (est.oct) est.oct.salir();
    if (est.esc) est.esc.salir();
    if (mundo) { mundo.destruir(); mundo = null; }
    limpiarVuelos(); quitarCampos(); quitarMar(); liberarGrupo(app, grupo); grupo = null; cola = []; est = {};
  },
  actualizar(app, dt, t) {
    actVuelos(dt);
    procesarCola(dt);
    if (mundo) mundo.actualizar(dt);
    if (mundo) campos.forEach(posCampo);
    actMar(dt);
    if (sub === 'metalico') actMetalico(dt, t);
    if (sub === 'redes') actGolpeRed(dt);
    if (sub === 'formacion') formacion.actualizar(app, dt);
    if (sub === 'octeto' && est.oct) est.oct.actualizar(dt);
    if (est.esc) est.esc.actualizar(dt, t);
  },
  caja() {
    if (sub === 'formacion') return formacion.caja();
    if (sub === 'octeto' && est.oct) return est.oct.caja();
    if (est.esc) return est.esc.caja();
    if (mundo && mundo.atomos.length) return mundo.caja();
    return grupo ? new THREE.Box3().setFromObject(grupo) : null;
  },
};
