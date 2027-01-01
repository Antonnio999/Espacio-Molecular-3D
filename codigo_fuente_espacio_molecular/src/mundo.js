// Mundo molecular: átomos, enlaces, reglas de valencia, geometría y representaciones
import * as THREE from 'three';
import {
  EL, MOL, esMetal, esNoble, electronesValencia, valencia, radioCov, radioVdw, radioIon,
  contar, formulaTexto, masaMolar, tipoEnlace, EXPANDE, formulaVis, colorDe,
} from './quimica.js';
import {
  GEO, MAT, matColor, matElemento, ponerCilindro, spriteTexto, cambiarTexto, texTexto, flecha, ponerFlecha,
  lineaPuntos, ponerLineaPuntos, estiloSimbolo,
} from './graficos.js';
import { cargaTexto, formulaHTML, num, sub } from './ui.js';
import { achicaSimbolo } from './acercar_calc.js';
import { reconocer } from './reconocer_calc.js';
import { crearLotes, molde } from './lotes.js';

export const LIMITE = 45;
export const ROTULO_ENLACE = 0.021; // alto del rótulo de un enlace, igual en pantalla a cualquier distancia
const FACT_ORDEN = [1, 0.89, 0.8];
const PASOS_HISTORIAL = 50; // deshacer y rehacer: hasta 50 pasos por sección (se vacían al cambiar de sección)
const _RX = new THREE.Vector3(), _RY = new THREE.Vector3();
const _d = new THREE.Vector3(), _e = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3(), _u = new THREE.Vector3(), _g = new THREE.Quaternion();
const QUIETO = 2e-4; // los pares dejan de acomodarse cuando ninguno se mueve más que esto
const AIRE_FLECHA = 0.32; // aire entre la flecha del dipolo y lo más salido de la molécula
// signos de carga parcial (δ+ y δ−): grandes, siempre encima y con 14 píxeles como mínimo
const estiloDelta = (positivo) => ({ color: positivo ? '#1E5AA8' : '#C8323C', tam: 64, peso: 900, contorno: '#FFFFFF', depthTest: false, orden: 16 });

const otro = (e, a) => (e.a === a ? e.b : e.a);

// Nube que muestra la atracción entre dos átomos: más densa al centro y suave en los bordes
export function matFuerza(color) {
  return new THREE.ShaderMaterial({
    // e1, e2: los dos átomos (centro y radio). La nube se desvanece al llegar a ellos: sin eso, de cerca se veía el corte recto donde entra en la esfera
    uniforms: { c: { value: new THREE.Color(color) }, a: { value: 0.5 }, e1: { value: new THREE.Vector4() }, e2: { value: new THREE.Vector4() } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; uniform float a; uniform vec4 e1; uniform vec4 e2; varying vec3 vN; varying vec3 vV; varying vec3 vP; float borde(vec4 e){ return e.w > 0.0 ? smoothstep(0.0, 0.45 * e.w, distance(vP, e.xyz) - e.w) : 1.0; } void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c, pow(f, 1.7) * a * borde(e1) * borde(e2)); }',
    transparent: true, depthWrite: false,
  });
}
const C_COMPARTIDO = '#18B4D8'; // el mismo celeste de los pares compartidos en Formación de enlaces
const COL_FUERZA = { cov: '#18B4D8', ion: '#F07A2E' };
const ESTILO_ROT = {
  ion: { color: '#B23A1E', fondo: 'rgba(255,244,238,0.95)', borde: '#F0A07A' },
  polar: { color: '#1E5AA8', fondo: 'rgba(238,245,255,0.95)', borde: '#9DB8E8' },
  apolar: { color: '#1F7A45', fondo: 'rgba(236,250,241,0.95)', borde: '#8FD0A8' },
};
// dos enlaces iguales (O–H y O–H del agua): con `pasoAPaso` el nombre se escribe una sola vez
const mismoEnlace = (x, e) => textoEnlace(x).txt === textoEnlace(e).txt;
export function textoEnlace(e) {
  if (e.t === 'ion') return { txt: 'iónico', k: 'ion' };
  const t = tipoEnlace(e.a.s, e.b.s);
  const k = t.tipo === 'apolar' || e.a.s === e.b.s ? 'apolar' : 'polar';
  return { txt: `covalente ${k}${e.o === 2 ? ' · doble' : e.o === 3 ? ' · triple' : ''}`, k };
}

function anguloIdeal(dom, lp) {
  if (dom <= 2) return 180;
  if (dom === 3) return lp ? 118 : 120;
  if (dom === 4) return [109.5, 107, 104.5, 104.5][lp] ?? 109.5;
  return 90;
}
const SEMILLAS = {
  1: [[0, 1, 0]], 2: [[1, 0, 0], [-1, 0, 0]],
  3: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0]],
  4: [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]],
};

// n lugares alrededor de un átomo, lo más separados posible entre sí y de los ángulos ya ocupados
function repartir(ocupa, n) {
  if (!n) return [];
  const T = Math.PI * 2, O = ocupa.map((g) => ((g % T) + T) % T).sort((x, y) => x - y);
  if (!O.length) return Array.from({ length: n }, (_, i) => Math.PI / 4 + i * T / n);
  const H = O.map((g, i) => ({ g, ancho: (i + 1 < O.length ? O[i + 1] : O[0] + T) - g, n: 0 }));
  for (let i = 0; i < n; i++) H.reduce((m, x) => (x.ancho / (x.n + 1) > m.ancho / (m.n + 1) + 1e-6 ? x : m)).n++;
  return H.flatMap((x) => Array.from({ length: x.n }, (_, i) => x.g + x.ancho * (i + 1) / (x.n + 1)));
}
export class Mundo {
  constructor(app, opt = {}) {
    this.app = app;
    this.grupo = new THREE.Group();
    app.scene.add(this.grupo);
    this.atomos = []; this.enlaces = []; this.comps = [];
    this.sig = 1;
    this.rep = opt.rep || 'kit';
    this.formas = opt.ligero ? [GEO.esferaL, GEO.cilL] : [GEO.esfera, GEO.cil]; // ligero: muchas moléculas chicas a la vez
    this.ver = { simbolos: true, nombres: false, polaridad: false, electrones: false, auto: true, rotulos: false, fuerza: false, ...(opt.ver || {}) };
    // Enlace covalente e iónico, donde se cuentan los electrones: un rótulo por tipo de enlace, y los pares libres y los electrones
    // sin pareja repartidos alrededor de su átomo en el plano que se mira de frente (`frente`), para que se vean todos
    this.matPar = opt.parDe ? matColor(opt.parDe) : MAT.par;
    this.pasoAPaso = !!opt.pasoAPaso; this.frente = opt.frente || new THREE.Quaternion();
    this.t = 0;
    this.editable = opt.editable !== false;
    this.escalaPaso = opt.escalaPaso || 1; // tamaño de cada paso del reacomodo (1 = normal; menos = los átomos se acomodan despacio)
    this.pasosRelajar = opt.pasosRelajar || 14; // iteraciones del reacomodo por cuadro: menos = los átomos se acomodan más despacio (sin latigazos)
    this.nombresAbajo = !!opt.nombresAbajo; // el nombre de cada molécula va debajo y centrado, siempre a la vista
    this.historial = [];
    this.futuro = []; // lo deshecho, para rehacer (se vacía con cualquier cambio nuevo)
    this.sel = null;
    this.sucio = true;
    this.efectos = [];
    this.alCambiar = null;
    // redes grandes: átomos, enlaces y electrones se dibujan instanciados (ver lotes.js)
    this.lotes = opt.lotes ? crearLotes(app, this.grupo) : null;
    this.halo = new THREE.Mesh(GEO.esfera, MAT.halo);
    this.halo.visible = false; this.halo.renderOrder = 2;
    this.grupo.add(this.halo);
  }

  /* ---------- creación ---------- */
  agregarAtomo(s, p, opt = {}) {
    const a = {
      id: this.sig++, s, p: p.clone(), f: new THREE.Vector3(), qx: opt.qx || 0, enl: [], dom: null,
      fijo: !!opt.fijo, mesh: null, lab: null, dots: new THREE.Group(), q: 0, qp: 0,
    };
    a.mesh = new THREE.Mesh(this.formas[0], matElemento(s));
    a.mesh.castShadow = true;
    a.mesh.userData.atomo = a;
    if (this.lotes) molde(a.mesh);
    a.lab = spriteTexto(s, 0.4, estiloSimbolo(colorDe(s)));
    a.lab.userData.letrero = false; // símbolo del átomo (también “Ca²⁺”): no es un letrero
    a.lab.userData.texto = s;
    a.dlt = spriteTexto('δ+', 0.5, estiloDelta(true));
    a.dlt.userData.minPx = 14;
    a.dlt.userData.ocluible = true; // si otro átomo más cercano lo tapa, baja a 0,25 (la sección da las esferas en app.letreros.esferas)
    a.dlt.visible = false;
    this.grupo.add(a.mesh, a.lab, a.dots, a.dlt);
    this.atomos.push(a);
    this.sucio = true;
    return a;
  }

  crearEnlace(a, b, o = 1, t = 'cov', opt = {}) {
    const e = { id: this.sig++, a, b, o, t, red: !!opt.red, g: new THREE.Group() };
    this.grupo.add(e.g);
    a.enl.push(e); b.enl.push(e);
    this.enlaces.push(e);
    this._construirEnlace(e);
    this.sucio = true;
    return e;
  }

  agregarMolecula(clave, centro = new THREE.Vector3(), opt = {}) {
    const m = MOL[clave];
    if (!m) return [];
    const q = opt.rot || new THREE.Quaternion();
    const nuevos = m.at.map(([s, x, y, z, qx]) => this.agregarAtomo(s, new THREE.Vector3(x, y, z).applyQuaternion(q).add(centro), { fijo: opt.fijo, qx: qx || 0 }));
    m.b.forEach(([i, j, o, t, r]) => this.crearEnlace(nuevos[i], nuevos[j], o, t || 'cov', { red: !!r }));
    this._recomponer();
    const c = nuevos[0] && this.compDe(nuevos[0]);
    if (c) c.dormido = !opt.relajar;
    return nuevos;
  }

  quitarAtomo(a) {
    [...a.enl].forEach(e => this.quitarEnlace(e));
    this.grupo.remove(a.mesh, a.lab, a.dots, a.dlt);
    a.lab.material.dispose(); a.dlt.material.dispose();
    this.atomos.splice(this.atomos.indexOf(a), 1);
    if (this.sel === a) this.seleccionar(null);
    this.sucio = true;
  }
  quitarEnlace(e) {
    this.grupo.remove(e.g);
    e.a.enl.splice(e.a.enl.indexOf(e), 1);
    e.b.enl.splice(e.b.enl.indexOf(e), 1);
    this.enlaces.splice(this.enlaces.indexOf(e), 1);
    this.sucio = true;
    [e.a, e.b].forEach(x => { x.dom = null; });
  }
  limpiar() {
    [...this.atomos].forEach(a => this.quitarAtomo(a));
    this.comps.forEach(c => this._quitarDecoracionComp(c));
    this.comps = [];
    this.seleccionar(null);
    this.sucio = true;
  }
  destruir() {
    this.limpiar();
    if (this.lotes) this.lotes.quitar();
    this.app.scene.remove(this.grupo);
  }

  /* ---------- reglas ---------- */
  electrones(a) {
    const ve = electronesValencia(a.s) ?? 0;
    const val = valencia(a.s) ?? 0;
    let cov = 0, gana = 0, pierde = 0;
    for (const e of a.enl) {
      if (e.red && e.t === 'ion') continue;
      if (e.t === 'cov') cov += e.o;
      else if (esMetal(a.s)) pierde += e.o; else gana += e.o;
    }
    // los átomos del período 3 en adelante pueden usar más electrones (octeto expandido: SO₂, H₂SO₄, PCl₅, SF₆…)
    const usados = cov + gana + pierde + Math.abs(a.qx);
    let vef = val;
    if (EXPANDE.has(a.s) && usados > val) vef = Math.min(ve, val + 2 * Math.ceil((usados - val) / 2));
    const libres = Math.max(0, vef - usados);
    const tot = ve + gana - pierde - a.qx;
    const lp = Math.max(0, Math.round((tot - cov - libres) / 2));
    return { ve, val, cov, gana, pierde, libres, lp, q: pierde - gana + a.qx };
  }

  // ¿Puede a formar un enlace más usando un par libre? (octeto expandido, solo con O, F, Cl o N, que son más electronegativos)
  puedeExpandir(a, b) {
    if (!EXPANDE.has(a.s) || !['O', 'F', 'Cl', 'N'].includes(b.s) || (EL[b.s].en ?? 0) <= (EL[a.s].en ?? 0)) return false;
    return this.electrones(a).lp > 0;
  }
  puedeEnlazar(a, b) {
    const ea = EL[a.s], eb = EL[b.s];
    if (a === b) return { ok: false, msg: '' };
    const xe = (x, y) => (x.s === 'Xe' || x.s === 'Kr') && (y.s === 'F' || y.s === 'O');
    if ((esNoble(a.s) || esNoble(b.s)) && !xe(a, b) && !xe(b, a)) {
      const n = esNoble(a.s) ? ea : eb;
      return { ok: false, msg: `El ${n.n.toLowerCase()} es un gas noble: ya tiene su capa de valencia completa y casi nunca forma enlaces.` };
    }
    if (esMetal(a.s) && esMetal(b.s)) return { ok: false, msg: 'Entre dos metales se forma un enlace metálico. Mírelo en Enlace químico → Enlace metálico.' };
    if (valencia(a.s) === null || valencia(b.s) === null) {
      const n = valencia(a.s) === null ? ea : eb;
      return { ok: false, msg: `En esta aplicación el ${n.n.toLowerCase()} no forma enlaces en el laboratorio. Pruebe con los elementos de los períodos 1 a 3.` };
    }
    const ex = a.enl.find(e => otro(e, a) === b);
    let la = this.electrones(a).libres, lb = this.electrones(b).libres;
    if (la < 1 && this.puedeExpandir(a, b)) la = 1;
    if (lb < 1 && this.puedeExpandir(b, a)) lb = 1;
    if (la < 1 || lb < 1) {
      const n = la < 1 ? a : b;
      const E = EL[n.s];
      const v = valencia(n.s);
      return { ok: false, msg: `El ${E.n.toLowerCase()} ya formó ${v === 1 ? 'su enlace' : `sus ${v} enlaces`}${esMetal(n.s) ? ' (ya cedió sus electrones de valencia)' : ': completó su ' + (n.s === 'H' ? 'dueto' : 'octeto')}.` };
    }
    if (ex && ex.o >= 3) return { ok: false, msg: 'Entre dos átomos se forman como máximo tres enlaces (enlace triple).' };
    return { ok: true, ex, tipo: (esMetal(a.s) !== esMetal(b.s)) ? 'ion' : 'cov' };
  }

  enlazar(a, b, opt = {}) {
    const r = this.puedeEnlazar(a, b);
    if (!r.ok) return r;
    if (opt.guardar !== false) this.guardar();
    let e = r.ex, msg;
    if (e) {
      e.o += 1;
      this._construirEnlace(e);
      msg = e.t === 'ion' ? `Se transfiere otro electrón: ahora la carga es mayor.` : (e.o === 2 ? 'Enlace doble: los átomos comparten 2 pares de electrones.' : 'Enlace triple: los átomos comparten 3 pares de electrones.');
    } else {
      if (opt.colocar !== false && this.compDe(a) !== this.compDe(b)) this._colocar(a, b, r.tipo);
      e = this.crearEnlace(a, b, 1, r.tipo);
      if (r.tipo === 'ion') {
        const met = esMetal(a.s) ? a : b, nom = met === a ? b : a;
        if (opt.efecto !== false) this._efectoElectron(met, nom); // la sección que ya lo mostró viajar no lo repite
        msg = `El ${EL[met.s].n.toLowerCase()} cede un electrón al ${EL[nom.s].n.toLowerCase()}: se forman iones que se atraen (enlace iónico).`;
      } else {
        const t = tipoEnlace(a.s, b.s);
        msg = `Enlace covalente ${t.tipo === 'apolar' ? 'apolar' : 'polar'}: ${EL[a.s].n.toLowerCase()} y ${EL[b.s].n.toLowerCase()} comparten un par de electrones.`;
      }
    }
    [a, b].forEach(x => { x.dom = null; });
    e.aparece = 0; // el enlace nuevo crece desde cada átomo hacia el centro
    this.sucio = true;
    this._despertar(a);
    return { ok: true, msg, enlace: e };
  }

  // Coloca la molécula de b para que b quede en un lugar libre de a
  _colocar(a, b, tipo) {
    const cb = this.compDe(b);
    const hacia = _d.subVectors(b.p, a.p).normalize().clone();
    if (hacia.lengthSq() < 0.5) hacia.set(1, 0, 0);
    // geometría libre: se respeta la dirección en que el usuario acercó el átomo. Paso a paso, también entre iones y en el primer enlace
    const libre = !this.ver.auto || (this.pasoAPaso && (tipo === 'ion' || !a.enl.length));
    let da = libre ? hacia : this.dirLibre(a, hacia);
    if (libre) {
      // si en esa dirección ya hay otro vecino, se usa la dirección opuesta (así se arman cadenas en línea recta)
      const vec = a.enl.map(e => new THREE.Vector3().subVectors(otro(e, a).p, a.p).normalize());
      if (vec.some(v => v.dot(da) > 0.8)) {
        const p1 = new THREE.Vector3(0, 1, 0).cross(da); if (p1.lengthSq() < 1e-3) p1.set(1, 0, 0).cross(da); p1.normalize();
        const p2 = new THREE.Vector3().crossVectors(da, p1);
        const cand = [da.clone().negate(), p1, p1.clone().negate(), p2, p2.clone().negate()];
        let mejor = cand[0], peor = 2;
        for (const c of cand) { const m = Math.max(...vec.map(v => v.dot(c))); if (m < peor - 1e-6) { peor = m; mejor = c; } }
        da = mejor.clone();
      }
    }
    const L = tipo === 'ion' ? this._largoIon(a, b) : (radioCov(a.s) + radioCov(b.s));
    const db = libre ? da.clone().negate() : this.dirLibre(b, da.clone().negate());
    const q = new THREE.Quaternion().setFromUnitVectors(db, da.clone().negate());
    const destino = a.p.clone().addScaledVector(da, L);
    const pivote = b.p.clone();
    for (const x of cb.atomos) {
      x.p.sub(pivote).applyQuaternion(q).add(destino);
      x.dom = null;
    }
  }

  dirLibre(a, hacia) {
    const dom = this.dominios(a);
    const libres = dom.filter(d => d.tipo === 'libre');
    if (!libres.length) return hacia.clone().normalize();
    let mejor = libres[0].v, mx = -2;
    for (const d of libres) { const k = d.v.dot(hacia); if (k > mx) { mx = k; mejor = d.v; } }
    return mejor.clone();
  }

  // Direcciones de pares libres y electrones desapareados (repulsión en la esfera)
  dominios(a) {
    const vec = a.enl.map(e => _w.subVectors(otro(e, a).p, a.p).clone().normalize());
    const { lp, libres } = this.electrones(a);
    const m = lp + libres;
    if (!m) { a.dom = null; return []; }
    const nCov = a.enl.filter(e => e.t === 'cov').length;
    if (nCov >= 2 && nCov + m >= 5) {
      const { L } = this._plantilla5(a);
      if (L.length >= m) { a.dom = L.slice(0, m); return a.dom.map((v, i) => ({ v, tipo: i < lp ? 'par' : 'libre' })); }
    }
    let ex = a.dom && a.dom.length === m ? a.dom : null;
    if (!ex) {
      if (!vec.length) {
        const base = SEMILLAS[m] || SEMILLAS[4];
        ex = []; for (let i = 0; i < m; i++) ex.push(new THREE.Vector3(...base[i % base.length]).normalize());
      } else {
        const s = vec.reduce((acc, v) => acc.add(v), new THREE.Vector3()).negate();
        if (s.lengthSq() < 1e-4) { s.set(0, 1, 0).cross(vec[0]); if (s.lengthSq() < 1e-4) s.set(0, 0, 1); }
        s.normalize();
        ex = []; for (let i = 0; i < m; i++) ex.push(s.clone().add(new THREE.Vector3(Math.sin(i * 2.4 + 1), Math.cos(i * 1.7 + 2), Math.sin(i * 3.1 + 0.5)).multiplyScalar(0.6)).normalize());
      }
    }
    const it = a.dom && a.dom.length === m ? 4 : 30;
    for (let k = 0; k < it; k++) {
      for (let i = 0; i < m; i++) {
        _e.set(0, 0, 0);
        for (const v of vec) { _c.subVectors(ex[i], v); const L = Math.max(_c.length(), 0.05); _e.addScaledVector(_c, 1 / (L * L * L)); }
        for (let j = 0; j < m; j++) if (j !== i) { _c.subVectors(ex[i], ex[j]); const L = Math.max(_c.length(), 0.05); _e.addScaledVector(_c, 1.15 / (L * L * L)); }
        ex[i].addScaledVector(_e, 0.06).normalize();
      }
    }
    a.dom = ex;
    return ex.map((v, i) => ({ v, tipo: i < lp ? 'par' : 'libre' }));
  }

  // paso a paso, la distancia va con el tamaño dibujado: si no, dos iones que se atraen terminaban más lejos que al empezar
  _largoIon(a, b) { return this.pasoAPaso ? (this._radioDe(a, true) + this._radioDe(b, true)) * 1.5 : radioIon(a.s) + radioIon(b.s); }
  largo(e) {
    if (e.t === 'ion') return this._largoIon(e.a, e.b);
    return (radioCov(e.a.s) + radioCov(e.b.s)) * FACT_ORDEN[Math.min(e.o, 3) - 1];
  }

  /* ---------- componentes (moléculas) ---------- */
  _recomponer() {
    const viejas = new Map();
    this.comps.forEach(c => { c.atomos.forEach(a => viejas.set(a, c)); });
    const visto = new Set(), nuevas = [];
    for (const a of this.atomos) {
      if (visto.has(a)) continue;
      const pila = [a], atomos = [], enl = new Set();
      visto.add(a);
      while (pila.length) {
        const x = pila.pop(); atomos.push(x);
        for (const e of x.enl) { enl.add(e); const y = otro(e, x); if (!visto.has(y)) { visto.add(y); pila.push(y); } }
      }
      const ant = viejas.get(a);
      nuevas.push({ id: this.sig++, atomos, enlaces: [...enl], dormido: ant ? ant.dormido && ant.atomos.length === atomos.length : false, fijo: atomos.some(x => x.fijo), eti: null, flecha: null });
    }
    this.comps.forEach(c => this._quitarDecoracionComp(c));
    this.comps = nuevas;
    for (const c of this.comps) {
      c.atomos.forEach(a => { a.comp = c; });
      const cnt = contar(c.atomos.map(a => a.s));
      c.cuenta = cnt;
      c.formula = formulaTexto(cnt);
      c.ionica = c.enlaces.some(e => e.t === 'ion');
      this._cargasParciales(c);
    }
    this.atomos.forEach(a => { const el = this.electrones(a); a.q = el.q; });
    for (const c of this.comps) {
      c.carga = c.atomos.reduce((s, a) => s + a.q, 0);
      // el nombre sale de la fórmula y de cómo están unidos los átomos (reconocer_calc.js): un isómero no lleva el nombre de otra sustancia
      const lugar = new Map(c.atomos.map((a, i) => [a, i]));
      c.rec = reconocer({ simbolos: c.atomos.map((a) => a.s), enlaces: c.enlaces.map((e) => [lugar.get(e.a), lugar.get(e.b), e.o, e.t]), carga: c.carga, libres: c.atomos.reduce((s, a) => s + this.electrones(a).libres, 0) });
      c.nombre = c.rec.nombre;
      c.formulaVis = c.rec.parecida ? c.formula : formulaVis(c.formula, c.carga); // C₂H₅OH es la del etanol, no la de su isómero
    }
    this.sucio = false;
    this._refrescarEtiquetas();
    this._reconstruirElectrones();
    if (this.alCambiar) this.alCambiar();
  }
  compDe(a) {
    if (this.sucio) this._recomponer();
    return a.comp;
  }
  _despertar(a) { if (this.sucio) this._recomponer(); if (a.comp) a.comp.dormido = false; }
  _quitarDecoracionComp(c) {
    if (c.eti) { this.grupo.remove(c.eti); c.eti.material.dispose(); c.eti = null; }
    if (c.flecha) { this.grupo.remove(c.flecha); c.flecha = null; }
  }
  centroComp(c) {
    const s = new THREE.Vector3();
    c.atomos.forEach(a => s.add(a.p));
    return s.multiplyScalar(1 / c.atomos.length);
  }
  moverComp(c, delta) {
    c.atomos.forEach(a => a.p.add(delta));
    const cen = this.centroComp(c);
    if (cen.length() > LIMITE) { const k = (cen.length() - LIMITE) / cen.length(); c.atomos.forEach(a => a.p.addScaledVector(cen, -k)); }
  }
  rotarComp(c, q, centro = this.centroComp(c)) {
    c.atomos.forEach(a => { a.p.sub(centro).applyQuaternion(q).add(centro); a.dom = null; });
  }

  _cargasParciales(c) {
    c.atomos.forEach(a => { a.qp = 0; });
    if (c.ionica) return;
    for (const e of c.enlaces) {
      const xa = EL[e.a.s].en, xb = EL[e.b.s].en;
      if (xa == null || xb == null) continue;
      const d = (xb - xa) * 0.3;
      e.a.qp += d; e.b.qp -= d;
    }
  }
  dipolo(c) {
    if (c.ionica || c.atomos.length < 2) return new THREE.Vector3();
    const cen = this.centroComp(c);
    const v = new THREE.Vector3();
    c.atomos.forEach(a => v.addScaledVector(_d.subVectors(a.p, cen), a.qp));
    return v;
  }

  /* ---------- relajación (geometría según repulsión de pares) ---------- */
  // Lo que depende solo de los enlaces (largos, ángulos ideales, pares que pueden chocar) se calcula una vez por
  // molécula: el componente `c` se rehace entero cada vez que cambian sus enlaces (_recomponer).
  _prepRelajar(c) {
    if (c._rel) return c._rel;
    const A = c.atomos;
    const vec = new Map(), vecCov = new Map();
    A.forEach(a => { vec.set(a, new Set(a.enl.map(e => otro(e, a)))); vecCov.set(a, new Set(a.enl.filter(e => e.t === 'cov').map(e => otro(e, a)))); });
    const largos = c.enlaces.map(e => this.largo(e));
    // ángulos: por cada átomo con 2 o más enlaces covalentes, sus vecinos y el ángulo ideal (o la figura de 5-6 pares)
    const angulos = [];
    for (const a of A) {
      const cov = a.enl.filter(e => e.t === 'cov');
      if (cov.length < 2) continue;
      const { lp, libres } = this.electrones(a);
      if (cov.length + lp + libres >= 5) angulos.push({ a, cov, pares5: lp + libres, x: null, th0: 0 });
      else angulos.push({ a, cov, pares5: 0, x: cov.map(e => otro(e, a)), th0: THREE.MathUtils.degToRad(anguloIdeal(cov.length + lp + libres, lp)) });
    }
    // pares de átomos que se repelen si se acercan demasiado, con su distancia mínima
    const px = [], py = [], pr = [];
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const x = A[i], y = A[j];
      const mismoSigno = x.q && y.q && Math.sign(x.q) === Math.sign(y.q);
      let R;
      // dentro de un ion poliatómico (como el sulfato) los oxígenos con carga no se empujan como iones sueltos
      let covCerca = vecCov.get(x).has(y);
      if (!covCerca) for (const z of vecCov.get(x)) if (vecCov.get(z).has(y)) { covCerca = true; break; }
      if (covCerca) continue;
      if (mismoSigno) R = this.pasoAPaso ? (this.radio(x) + this.radio(y)) * 1.6 : (radioIon(x.s) + radioIon(y.s)) * 1.35;
      else {
        const vx = vec.get(x);
        if (vx.has(y)) continue;
        let es13 = false;
        for (const z of vx) if (vec.get(z).has(y)) { es13 = true; break; }
        if (es13) continue;
        R = (radioVdw(x.s) + radioVdw(y.s)) * 0.82;
      }
      px.push(x); py.push(y); pr.push(R);
    }
    c._rel = { largos, angulos, px, py, pr: Float64Array.from(pr) };
    return c._rel;
  }

  _relajar(c, n) {
    const A = c.atomos;
    if (A.length < 2 || c.fijo) { c.dormido = true; return; }
    const kb = 0.55, ka = 0.22, kr = 0.12;
    const { largos, angulos, px: PX, py: PY, pr: PR } = this._prepRelajar(c);
    const E = c.enlaces;
    let maxF = 0;
    for (let it = 0; it < n; it++) {
      for (const a of A) a.f.set(0, 0, 0);
      for (let k = 0; k < E.length; k++) {
        const e = E[k];
        _d.subVectors(e.b.p, e.a.p);
        const L = _d.length() || 1e-6;
        _d.multiplyScalar((L - largos[k]) * kb / L);
        e.a.f.add(_d); e.b.f.sub(_d);
      }
      for (const g of angulos) {
        const a = g.a;
        if (!g.x) { this._vsepr5(a, g.cov, g.pares5, ka); continue; }
        const X = g.x, th0 = g.th0;
        for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) {
          const x = X[i], y = X[j];
          const u = _d.subVectors(x.p, a.p), lu = u.length() || 1e-6; u.multiplyScalar(1 / lu);
          const v = _e.subVectors(y.p, a.p), lv = v.length() || 1e-6; v.multiplyScalar(1 / lv);
          const cs = THREE.MathUtils.clamp(u.dot(v), -1, 1), th = Math.acos(cs);
          const f = ka * 1.6 * (th0 - th);
          if (Math.abs(f) < 1e-6) continue;
          const px = _w.copy(u).multiplyScalar(cs).sub(v);
          if (px.lengthSq() < 1e-10) { px.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5); px.addScaledVector(u, -px.dot(u)); }
          px.normalize();
          const py = _c.copy(v).multiplyScalar(cs).sub(u);
          if (py.lengthSq() < 1e-10) py.copy(px); else py.normalize();
          x.f.addScaledVector(px, f); y.f.addScaledVector(py, f);
          a.f.addScaledVector(px, -f).addScaledVector(py, -f);
        }
      }
      for (let k = 0; k < PX.length; k++) {
        const x = PX[k], y = PY[k], R = PR[k];
        _d.subVectors(y.p, x.p);
        const L = _d.length() || 1e-6;
        if (L >= R) continue;
        _d.multiplyScalar(-(R - L) * kr / L);
        x.f.add(_d); y.f.sub(_d);
      }
      maxF = 0;
      for (const a of A) {
        const m = a.f.length();
        if (m > maxF) maxF = m;
        // paso = fuerza × 0,25 (antes 0,5): con 0,5 los carbonos del medio de una cadena o un anillo se pasaban de
        // largo y quedaban yendo y viniendo para siempre (etanol, benceno, glucosa… nunca se dormían)
        const paso = Math.min(0.12, m * 0.25) * this.escalaPaso;
        if (m > 1e-9) a.p.addScaledVector(a.f, paso / m);
      }
    }
    if (maxF < 0.0025) c.dormido = true;
  }

  // 5 o 6 pares alrededor (PCl₅, SF₄, ClF₃, XeF₂, SF₆, XeF₄): se usa la figura ideal de la TRPEV.
  // Bipirámide trigonal: los pares libres van al ecuador. Octaedro: dos pares libres quedan enfrentados.
  _plantilla5(a) {
    const cov = a.enl.filter(e => e.t === 'cov');
    const { lp, libres } = this.electrones(a);
    const m = lp + libres, n = cov.length, dom = n + m;
    const V = cov.map(e => new THREE.Vector3().subVectors(otro(e, a).p, a.p).normalize());
    const T = new Array(n).fill(null), L = [];
    const perp = (v, u) => { const w = v.clone().addScaledVector(u, -v.dot(u)); if (w.lengthSq() < 1e-6) { w.set(1, 0, 0).addScaledVector(u, -u.x); if (w.lengthSq() < 1e-6) w.set(0, 0, 1).addScaledVector(u, -u.z); } return w.normalize(); };
    const asignar = (idx, slots) => { // cada vecino a la posición libre más cercana; las que sobran son pares libres
      const usado = new Array(slots.length).fill(false);
      idx.forEach(i => { let b = -1, bd = -3; slots.forEach((sl, k) => { if (!usado[k] && sl.dot(V[i]) > bd) { bd = sl.dot(V[i]); b = k; } }); if (b >= 0) { usado[b] = true; T[i] = slots[b]; } });
      slots.forEach((sl, k) => { if (!usado[k]) L.push(sl); });
    };
    let bi = 0, bj = 1, bd = 2;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = V[i].dot(V[j]); if (d < bd) { bd = d; bi = i; bj = j; } }
    if (dom === 6 && m === 2 && n === 4) {
      // cuadrada plana: el plano de los 4 vecinos; los pares libres, arriba y abajo
      const N = new THREE.Vector3();
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const c = new THREE.Vector3().crossVectors(V[i], V[j]); if (c.dot(N) < 0) c.negate(); N.add(c); }
      if (N.lengthSq() < 1e-6) N.set(0, 0, 1);
      N.normalize();
      const e1 = perp(V[0], N), e2 = new THREE.Vector3().crossVectors(N, e1);
      L.length = 0;
      asignar([0, 1, 2, 3], [e1, e2, e1.clone().negate(), e2.clone().negate()]);
      L.length = 0; L.push(N.clone(), N.clone().negate());
      return { T, L, V, cov };
    }
    let u;
    if (n >= 2) u = V[bi].clone().sub(V[bj]).normalize();
    else u = n ? V[0].clone() : new THREE.Vector3(0, 1, 0);
    const resto = [];
    for (let i = 0; i < n; i++) if (n < 2 || (i !== bi && i !== bj)) resto.push(i);
    if (n >= 2) { T[bi] = u.clone(); T[bj] = u.clone().negate(); }
    const e1 = perp(resto.length ? V[resto[0]] : new THREE.Vector3(0.3, 0.7, 0.2), u);
    if (dom === 5) {
      const q = new THREE.Quaternion().setFromAxisAngle(u, (2 * Math.PI) / 3);
      const e2 = e1.clone().applyQuaternion(q), e3 = e2.clone().applyQuaternion(q);
      asignar(resto, [e1, e2, e3]);
    } else {
      const e2 = new THREE.Vector3().crossVectors(u, e1);
      asignar(resto, [e1, e2, e1.clone().negate(), e2.clone().negate()]);
      if (n < 2) L.push(u.clone(), u.clone().negate());
    }
    return { T, L, V, cov };
  }
  _vsepr5(a, cov, nPares, ka) {
    const { T, V } = this._plantilla5(a);
    const f = new THREE.Vector3();
    cov.forEach((e, i) => {
      if (!T[i]) return;
      const x = otro(e, a);
      const L = x.p.distanceTo(a.p);
      f.subVectors(T[i], V[i]).multiplyScalar(ka * 2.4 * L);
      x.f.add(f); a.f.sub(f);
    });
  }

  /* ---------- visuales ---------- */
  radio(a) { return this._radioDe(a, a.q !== 0); }
  _radioDe(a, conCarga) {
    // en el OH⁻ el oxígeno conserva su tamaño de átomo unido: con el de ion suelto taparía el par que comparte
    const ion = conCarga && !(this.pasoAPaso && a.enl.some((e) => e.t === 'cov'));
    if (this.rep === 'compacto') return ion ? radioIon(a.s) : radioVdw(a.s);
    if (this.rep === 'varillas') return 0.15;
    const base = ion ? 0.12 + 0.42 * radioIon(a.s) : 0.16 + 0.42 * radioCov(a.s);
    return this.rep === 'lewis' ? base * 0.72 : base;
  }

  _construirEnlace(e) {
    while (e.g.children.length) { const c = e.g.children[0]; e.g.remove(c); if (c.userData.desechable) c.material.dispose(); }
    e.rot = null; e.nube = null;
    // rótulo con el tipo de enlace y nube de atracción (se usan en Enlace químico)
    const enRed = e.red && (e.a.fijo || e.b.fijo); // en las redes cristalinas serían demasiados rótulos
    if (this.ver.rotulos && !enRed && !(this.pasoAPaso && this.enlaces.some((x) => x !== e && x.rot && mismoEnlace(x, e)))) {
      const { txt, k } = textoEnlace(e);
      e.rot = spriteTexto(txt, ROTULO_ENLACE, { ...ESTILO_ROT[k], tam: 44, peso: 900, padding: 14, depthTest: false, orden: 16 });
      e.rot.material.sizeAttenuation = false; // mismo tamaño en pantalla aunque se acerque la cámara
      e.rot.userData.ocluible = true; e.rot.userData.base = e.rot.scale.clone();
      e.rot.userData.desechable = true; e.rot.userData.rotulo = true; e.rot.userData.texto = txt;
      e.g.add(e.rot);
    }
    if (this.ver.fuerza && !enRed) {
      e.nube = new THREE.Mesh(GEO.esfera, matFuerza(COL_FUERZA[e.t === 'ion' ? 'ion' : 'cov']));
      e.nube.userData.desechable = true; e.nube.userData.noTocar = true; e.nube.renderOrder = 3;
      e.g.add(e.nube);
    }
    if (e.t === 'ion') {
      const lp = lineaPuntos(7, '#8E97A8', 0.05);
      lp.children.forEach(m => { m.userData.enlace = e; if (this.lotes) molde(m); });
      e.g.add(lp);
      return;
    }
    const n = e.o;
    for (let k = 0; k < n; k++) {
      for (const x of [e.a, e.b]) {
        const mat = this.rep === 'lewis' ? MAT.ionico : (x.s === 'H' ? MAT.enlaceH : matElemento(x.s));
        const m = new THREE.Mesh(this.formas[1], mat);
        m.userData.enlace = e; m.userData.palito = true;
        if (this.lotes) molde(m);
        e.g.add(m);
      }
    }
    const pares = this.ver.pares && this.rep === 'kit'; // los electrones compartidos también se ven sobre la varilla
    if (this.rep === 'lewis' || pares) {
      for (let k = 0; k < 2 * n; k++) { const d = new THREE.Mesh(GEO.esferaB, pares ? matColor(C_COMPARTIDO, { emissive: new THREE.Color(C_COMPARTIDO), emissiveIntensity: 0.4 }) : MAT.electron); d.scale.setScalar(pares ? 0.085 : 0.07); d.userData.punto = true; if (this.lotes) molde(d); e.g.add(d); }
    }
  }

  _posFuerza(e, cam, crece = 1) {
    const pa = e.a.p, pb = e.b.p;
    _d.subVectors(pb, pa);
    const L = _d.length() || 1e-6;
    const dir = _d.clone().multiplyScalar(1 / L);
    if (e.nube) {
      // en un enlace polar la nube de electrones se corre hacia el átomo más electronegativo
      let corr = 0;
      if (e.t !== 'ion') { const xa = EL[e.a.s].en ?? 2, xb = EL[e.b.s].en ?? 2; corr = THREE.MathUtils.clamp((xb - xa) * 0.12, -0.22, 0.22); }
      else corr = esMetal(e.a.s) ? 0.12 : -0.12;
      const c = pa.clone().lerp(pb, 0.5 + corr);
      e.nube.position.copy(c);
      e.nube.material.uniforms.e1.value.set(pa.x, pa.y, pa.z, this.radio(e.a)); e.nube.material.uniforms.e2.value.set(pb.x, pb.y, pb.z, this.radio(e.b));
      e.nube.quaternion.setFromUnitVectors(_w.set(1, 0, 0), dir);
      const grosor = e.t === 'ion' ? 0.5 : 0.3 + 0.06 * e.o;
      e.nube.scale.set(L * 0.5 + 0.12, grosor, grosor);
      e.nube.material.uniforms.a.value = (e.t === 'ion' ? 0.42 : 0.55) * (0.85 + 0.15 * Math.sin(this.t * 3 + e.id)) * crece;
    }
    if (e.rot) {
      const sala = this.app.letraSala || 1; // en el Modo docente se lee desde el fondo de la sala
      const alto = e.rot.userData.base.y * cam.projectionMatrix.elements[5] * innerHeight / 2; // en píxeles: en el celular vertical quedaba en la mitad
      e.rot.scale.copy(e.rot.userData.base).multiplyScalar(sala * (this.pasoAPaso ? Math.max(1.3, 22 / alto) : 1));
      if (this.pasoAPaso) this._rotuloLibre(e, cam);
      else {
        // el rótulo va al lado del enlace, hacia afuera de la molécula, sin tapar los átomos
        const vista = _e.subVectors(cam.position, pa).normalize();
        const lado = new THREE.Vector3().crossVectors(dir, vista);
        if (lado.lengthSq() < 1e-4) lado.set(0, 1, 0);
        lado.normalize();
        const cen = e.a.comp ? this.centroComp(e.a.comp) : pa;
        const mid = pa.clone().lerp(pb, 0.5);
        if (lado.dot(_c.subVectors(mid, cen)) < 0) lado.negate();
        e.rot.position.copy(mid).addScaledVector(lado, 0.3 * sala);
      }
      // si el enlace se ve muy corto en pantalla (cámara lejos), el rótulo se oculta para no amontonar textos
      const na = pa.clone().project(cam), nb = pb.clone().project(cam);
      const largoPantalla = Math.hypot((na.x - nb.x) * cam.aspect, na.y - nb.y);
      e.rot.visible = crece > 0.6 && (this.pasoAPaso || largoPantalla > 0.12);
    }
  }
  // Un solo rótulo por tipo de enlace: se escribe hacia afuera, junto a cualquiera de los enlaces iguales y del lado donde no
  // cae sobre un átomo, un electrón ni otro rótulo. Se queda donde está mientras siga despejado: al girar no salta de un lado a otro
  _rotuloLibre(e, cam) {
    const der = _RX.set(1, 0, 0).applyQuaternion(cam.quaternion), arr = _RY.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const bolas = [];
    for (const a of this.atomos) { bolas.push([a.p.dot(der), a.p.dot(arr), this.radio(a)]); for (const d of a.dots.children) bolas.push([d.position.dot(der), d.position.dot(arr), 0.1]); }
    for (const x of this.enlaces) if (x.t === 'cov') for (const k of [0.35, 0.65]) bolas.push([THREE.MathUtils.lerp(x.a.p.dot(der), x.b.p.dot(der), k), THREE.MathUtils.lerp(x.a.p.dot(arr), x.b.p.dot(arr), k), 0.12]);
    const otros = this.enlaces.filter((x) => x !== e && x.rot && x.rot.visible && x.rotCaja).map((x) => x.rotCaja);
    const probar = ([f, sg, corre, aire]) => { // corre y aire: cuánto se desliza a lo largo del enlace y cuánto se aparta, para dejar libre un par de electrones
      const pa = f.a.p, pb = f.b.p, x0 = (pa.dot(der) + pb.dot(der)) / 2, y0 = (pa.dot(arr) + pb.dot(arr)) / 2;
      let ux = pb.dot(der) - pa.dot(der), uy = pb.dot(arr) - pa.dot(arr); const L = Math.hypot(ux, uy); if (L < 1e-3) { ux = 1; uy = 0; } else { ux /= L; uy /= L; }
      const sx = -uy * sg, sy = ux * sg, lejos = THREE.MathUtils.lerp(0.24, Math.max(this.radio(f.a), this.radio(f.b)) + 0.12, Math.abs(sy)) + aire;
      const cx = 0.5 - 0.5 * THREE.MathUtils.clamp(sx * 1.5, -1, 1), cy = 0.5 - 0.5 * THREE.MathUtils.clamp(sy * 1.5, -1, 1);
      const pos = pa.clone().lerp(pb, 0.5).addScaledVector(der, sx * lejos + ux * corre).addScaledVector(arr, sy * lejos + uy * corre);
      const d = pos.distanceTo(cam.position), w = e.rot.scale.x * d, alto = e.rot.scale.y * d, x = x0 + sx * lejos + ux * corre - cx * w, y = y0 + sy * lejos + uy * corre - cy * alto;
      const caja = [x, y, x + w, y + alto];
      let choca = bolas.reduce((k, [bx, by, r]) => k + Math.max(0, r + 0.05 - Math.hypot(bx - THREE.MathUtils.clamp(bx, caja[0], caja[2]), by - THREE.MathUtils.clamp(by, caja[1], caja[3]))), (Math.abs(corre) + aire) * 0.01);
      // y tampoco se sale de la pantalla
      _w.copy(pos).project(cam); const an = e.rot.scale.x * cam.projectionMatrix.elements[0], iz = _w.x - cx * an;
      choca += (Math.max(0, iz + an - 0.97) + Math.max(0, -0.97 - iz)) * d;
      for (const o of otros) choca += Math.max(0, Math.min(caja[2], o[2]) - Math.max(caja[0], o[0])) * Math.max(0, Math.min(caja[3], o[3]) - Math.max(caja[1], o[1])) * 4;
      return { f, sg, corre, aire, pos, cx, cy, caja, choca };
    };
    const iguales = this.enlaces.filter((x) => x === e || mismoEnlace(x, e));
    let m = e.rotEn && iguales.includes(e.rotEn[0]) ? probar(e.rotEn) : null;
    if (!m || m.choca > 0.015) for (const f of iguales) for (const aire of [0, 0.3]) for (const corre of [0, 0.4, -0.4, 0.8, -0.8]) for (const sg of [1, -1]) { const p = probar([f, sg, corre, aire]); if (!m || p.choca < m.choca - 0.02) m = p; }
    e.rotEn = [m.f, m.sg, m.corre, m.aire]; e.rotCaja = m.caja;
    e.rot.center.set(m.cx, m.cy); e.rot.position.copy(m.pos);
  }

  _posEnlace(e, cam) {
    e.g.visible = this.rep !== 'compacto' || e.t === 'ion' || !!e.rot;
    if (!e.g.visible) return;
    const pa = e.a.p, pb = e.b.p;
    if (e.aparece !== undefined && e.aparece < 1) e.aparece = Math.min(1, e.aparece + (this._dt || 0.016) * 2.2);
    const avance = e.aparece === undefined ? 1 : e.aparece * e.aparece * (3 - 2 * e.aparece);
    if (e.rot || e.nube) this._posFuerza(e, cam, avance);
    if (e.t === 'ion') { const lp = e.g.children.find(m => m.isGroup); ponerLineaPuntos(lp, pa, pb, this.radio(e.a) * 0.9, this.radio(e.b) * 0.9); lp.scale.setScalar(1); lp.children.forEach((m, i) => { m.visible = i / lp.children.length <= avance; }); return; }
    if (this.rep === 'compacto') { e.g.children.forEach(m => { if (m.userData.palito) m.visible = false; }); return; }
    _d.subVectors(pb, pa);
    const L = _d.length() || 1e-6;
    const dir = _d.clone().multiplyScalar(1 / L);
    const perp = this._perp(e, dir, cam);
    const n = e.o;
    const rep = this.rep;
    const r = rep === 'varillas' ? [0.15, 0.085, 0.07][n - 1] : rep === 'lewis' ? 0.03 : [0.085, 0.062, 0.052][n - 1];
    const sep = rep === 'varillas' ? 0.14 : rep === 'lewis' ? 0.0 : (n === 2 ? 0.105 : 0.15);
    const offs = n === 1 ? [0] : n === 2 ? [-sep, sep] : [-sep, 0, sep];
    const sticks = e.g.children.filter(m => m.userData.palito);
    const lewis = rep === 'lewis';
    const puntos = lewis || this.ver.pares ? e.g.children.filter(m => m.userData.punto) : [];
    const alOjo = puntos.length && !lewis ? _u.subVectors(cam.position, pa).addScaledVector(dir, -_u.dot(dir)).normalize().clone() : null;
    for (let k = 0; k < (lewis ? 1 : n); k++) {
      const crece = k < n - 1 ? 1 : avance; // en un enlace doble o triple crece solo el par nuevo
      const oa = pa.clone().addScaledVector(perp, offs[k] ?? 0), ob = pb.clone().addScaledVector(perp, offs[k] ?? 0);
      const mid = oa.clone().lerp(ob, 0.5);
      ponerCilindro(sticks[2 * k], oa, crece < 1 ? oa.clone().lerp(mid, Math.max(0.02, crece)) : mid, r);
      ponerCilindro(sticks[2 * k + 1], crece < 1 ? ob.clone().lerp(mid, Math.max(0.02, crece)) : mid, ob, r);
      sticks[2 * k].visible = sticks[2 * k + 1].visible = true;
      // el par compartido: cada electrón sale de su átomo y los dos se encuentran en el medio, por delante de la varilla
      if (alOjo) [[oa, 1, e.a], [ob, -1, e.b]].forEach(([o, sg, x], i) => {
        const m = puntos[2 * k + i]; if (!m) return;
        const ini = this.radio(x) + 0.1, fin = L / 2 + (this.radio(e.a) - this.radio(e.b)) * 0.5 * sg - 0.1;
        m.position.copy(o).addScaledVector(dir, sg * (ini + (fin - ini) * crece)).addScaledVector(alOjo, r + 0.05);
      });
    }
    if (lewis) {
      for (let k = 1; k < n; k++) { sticks[2 * k].visible = sticks[2 * k + 1].visible = false; }
      const w = this._perp(e, dir, null); // fijos al enlace: no giran con la cámara
      const mid = pa.clone().lerp(pb, 0.5);
      puntos.forEach((m, i) => {
        const par = Math.floor(i / 2), lado = i % 2 ? 1 : -1;
        const desp = (par - (n - 1) / 2) * 0.2;
        m.position.copy(mid).addScaledVector(dir, desp).addScaledVector(w, lado * 0.13);
      });
    }
  }
  _perp(e, dir, cam) {
    for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) {
      for (const f of x.enl) {
        const z = otro(f, x);
        if (z === y) continue;
        const v = new THREE.Vector3().subVectors(z.p, x.p);
        v.addScaledVector(dir, -v.dot(dir));
        if (v.lengthSq() > 1e-3) return v.normalize();
      }
    }
    const vista = cam ? new THREE.Vector3().subVectors(cam.position, e.a.p).normalize() : new THREE.Vector3(0, 0, 1);
    const v = new THREE.Vector3().crossVectors(dir, vista);
    if (v.lengthSq() < 1e-3) v.set(0, 1, 0).cross(dir);
    if (v.lengthSq() < 1e-3) v.set(1, 0, 0).cross(dir);
    return v.normalize();
  }

  _reconstruirElectrones() {
    for (const a of this.atomos) {
      a.elec = null;
      while (a.dots.children.length) a.dots.remove(a.dots.children[0]);
      if (!(this.ver.electrones || this.rep === 'lewis')) continue;
      const { lp, libres } = this.electrones(a);
      for (let i = 0; i < lp * 2; i++) { const m = new THREE.Mesh(GEO.esferaB, this.matPar); m.scale.setScalar(0.07); if (this.lotes) molde(m); a.dots.add(m); }
      for (let i = 0; i < libres; i++) { const m = new THREE.Mesh(GEO.esferaB, MAT.libre); m.scale.setScalar(0.085); if (this.lotes) molde(m); a.dots.add(m); }
    }
  }
  // el signo δ va al lado contrario de los enlaces, a 1,3 radios del átomo, tal como se ve en la pantalla
  _posDelta(a, r, cam) {
    _d.set(0, 0, 0);
    for (const e of a.enl) _d.sub(_w.subVectors((e.a === a ? e.b : e.a).p, a.p).normalize());
    _e.subVectors(cam.position, a.p).normalize();
    _d.addScaledVector(_e, -_d.dot(_e)); // solo la parte que se ve de frente
    // enlaces que se compensan (CO₂, CH₄) o que apuntan hacia la cámara: arriba
    if (_d.lengthSq() < 0.09) _d.set(0, 1, 0).applyQuaternion(cam.quaternion);
    a.dlt.position.copy(a.p).addScaledVector(_d.normalize(), r * 1.3);
  }
  // Los electrones van quietos junto a su átomo, cada par en la dirección que le toca por la repulsión: no miran a la cámara ni se
  // siguen acomodando solos. Se vuelven a calcular únicamente si un átomo vecino cambió de lugar.
  paresFijos(a) {
    const n = a.enl.length;
    let E = a.elec, cambio = !E;
    if (!E) E = a.elec = { rel: new Float32Array(n * 3), lista: [], quieto: false };
    a.enl.forEach((e, i) => {
      _c.subVectors(otro(e, a).p, a.p);
      for (let k = 0; k < 3; k++) { const v = _c.getComponent(k); if (Math.abs(E.rel[i * 3 + k] - v) > 1e-4) { E.rel[i * 3 + k] = v; cambio = true; } }
    });
    if (!cambio && E.quieto) return E.lista;
    let vueltas = a.dom ? 1 : 90, corrido = 0, dom;
    do {
      const antes = a.dom ? a.dom.map((v) => v.clone()) : null;
      dom = this.dominios(a);
      corrido = antes && antes.length === dom.length ? Math.max(0, ...dom.map((d, i) => d.v.distanceTo(antes[i]))) : 1;
    } while (corrido > QUIETO && --vueltas > 0);
    E.quieto = corrido <= QUIETO;
    // marco propio de la molécula: normal = la del plano de sus enlaces (o hacia el frente, si es recta)
    const normal = new THREE.Vector3(0, 0, 1), V = a.enl.map((e) => new THREE.Vector3().subVectors(otro(e, a).p, a.p).normalize());
    let giro = null;
    if (V.length === 1) {
      const y = otro(a.enl[0], a), eje = V[0], lado = new THREE.Vector3();
      for (const f of y.enl) { const z = otro(f, y); if (z === a) continue; lado.subVectors(z.p, y.p); lado.addScaledVector(eje, -lado.dot(eje)); if (lado.lengthSq() > 1e-2) break; }
      if (lado.lengthSq() <= 1e-2) { lado.set(0, 0, 1).cross(eje); if (lado.lengthSq() < 1e-3) lado.set(1, 0, 0); }
      lado.normalize(); normal.crossVectors(lado, eje).normalize();
      // alrededor de su único enlace los pares pueden quedar en cualquier ángulo: el primero se deja en el plano de la molécula
      if (dom.length > 1) {
        _u.copy(dom[0].v).addScaledVector(eje, -dom[0].v.dot(eje));
        if (_u.lengthSq() > 1e-3) giro = new THREE.Quaternion().setFromAxisAngle(eje, Math.atan2(_w.crossVectors(_u, lado).dot(eje), _u.dot(lado)));
      }
    } else if (V.length > 1) {
      _u.crossVectors(V[0], V[1]);
      if (_u.lengthSq() > 1e-3) normal.copy(_u).normalize(); else { normal.addScaledVector(V[0], -normal.dot(V[0])); if (normal.lengthSq() < 1e-3) normal.set(0, 1, 0); normal.normalize(); }
    }
    E.lista = dom.map(({ v, tipo }) => {
      const dir = v.clone(); if (giro) dir.applyQuaternion(giro);
      const w = new THREE.Vector3().crossVectors(normal, dir); // los dos electrones de un par, uno al lado del otro
      if (w.lengthSq() < 1e-2) w.set(0, 1, 0).cross(dir);
      if (w.lengthSq() < 1e-2) w.set(1, 0, 0);
      return { v: dir, w: w.normalize(), tipo };
    });
    return E.lista;
  }
  // a.socios (opcional): [[átomo, pares o electrones]] con los que se va a unir; sus electrones sin pareja ya miran hacia ellos
  _electronesDeFrente(a, r, D) {
    const der = _RX.set(1, 0, 0).applyQuaternion(this.frente), arr = _RY.set(0, 1, 0).applyQuaternion(this.frente);
    const hacia = (x) => { _d.subVectors(x.p, a.p); const u = _d.dot(der), v = _d.dot(arr); return Math.hypot(u, v) > 0.25 * _d.length() ? Math.atan2(v, u) : null; };
    const { lp, libres } = this.electrones(a), ocupa = a.enl.map((e) => hacia(otro(e, a))).filter((g) => g !== null), solos = [], viaja = [];
    for (const [x, n] of a.socios || []) {
      const e = a.enl.find((f) => otro(f, a) === x), quedan = n - (e ? e.o : 0), g = hacia(x);
      if (g !== null) for (let k = 0; k < quedan && solos.length < libres; k++) { viaja.push(!!a.enViaje && x === a.haciaDonde); solos.push(g + (e ? (k % 2 ? -0.62 : 0.62) : (k - (quedan - 1) / 2) * 0.55)); }
    }
    ocupa.push(...solos);
    const sinLugar = libres - solos.length, van = repartir(ocupa, lp + sinLugar);
    const meta = [...van.slice(0, lp), ...solos, ...van.slice(lp)];
    // al cambiar algo, cada uno se corre a su lugar nuevo por el camino corto
    const k = 1 - Math.exp(-(this._dt || 0.016) * 9), A = a.angulos && a.angulos.length === meta.length ? a.angulos : null;
    a.angulos = meta.map((g, i) => { if (!A) return g; const d = Math.atan2(Math.sin(g - A[i]), Math.cos(g - A[i])); return A[i] + d * k; });
    let j = 0;
    a.angulos.forEach((g, i) => {
      const cs = Math.cos(g), sn = Math.sin(g);
      for (const s of i < lp ? [0.085, -0.085] : [0]) { const m = D[j++]; if (!m) continue; m.visible = !viaja[i - lp]; // el que va volando no se dibuja también en su átomo
        m.position.copy(a.p).addScaledVector(der, cs * (r + 0.16) - sn * s).addScaledVector(arr, sn * (r + 0.16) + cs * s); }
    });
  }
  _posElectrones(a, r) {
    const D = a.dots.children;
    if (!D.length) return;
    if (this.pasoAPaso) { this._electronesDeFrente(a, r, D); return; }
    let k = 0;
    for (const d of this.paresFijos(a)) {
      for (const s of d.tipo === 'par' ? [0.085, -0.085] : [0]) { const m = D[k++]; if (m) m.position.copy(a.p).addScaledVector(d.v, r + 0.18).addScaledVector(d.w, s); }
    }
  }

  _refrescarEtiquetas() {
    for (const a of this.atomos) {
      const t = a.s + cargaTexto(a.q);
      if (a.lab.userData.texto !== t) {
        cambiarTexto(a.lab, t, estiloSimbolo(colorDe(a.s)));
        a.lab.userData.texto = t;
      }
      const dt = a.qp > 0 ? 'δ+' : 'δ−';
      cambiarTexto(a.dlt, dt, estiloDelta(a.qp > 0));
    }
    for (const c of this.comps) {
      if (c.atomos.length < 2 && !this.ver.nombres) continue;
      if (this.ver.nombres) {
        const fs = (c.formulaVis || c.formula).replace(/\d+/g, (d) => sub(d));
        let t = c.nombre ? `${c.nombre} · ${fs}` : fs;
        if (this.ver.polaridad && c.atomos.length > 1) t += c.ionica ? ' · iónico' : (this.dipolo(c).length() > 0.12 ? ' · polar' : ' · apolar');
        c.eti = spriteTexto(t, 0.026, { color: '#17202E', fondo: 'rgba(255,255,255,0.92)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });
        c.eti.material.sizeAttenuation = false;
        if (this.nombresAbajo) { c.eti.center.set(0.5, 1); c.eti.material.depthTest = false; c.eti.renderOrder = 20; }
        this.grupo.add(c.eti);
      }
      if (this.ver.polaridad && !c.ionica && c.atomos.length > 1) {
        c.flecha = flecha('#E0571F', 0.06);
        this.grupo.add(c.flecha);
      }
    }
  }

  // Biomoléculas en un celular: el nombre va en un renglón y la fórmula en otro, con la letra de al menos 12 px (en uno solo y a su
  // tamaño quedaba en 8 px, y agrandado chocaba con el de al lado)
  _nombreLegible(s, cam) {
    const u = s.userData, dos = !!(this.app.compacto && this.app.compacto());
    u.junto = u.junto || u.dice;
    if (!!u.dos !== dos) { u.dos = dos; u.alto = dos ? 0.052 : 0.026; cambiarTexto(s, dos ? u.junto.replace(' · ', '\n') : u.junto, u.opt); }
    if (!dos) return;
    const alto = u.alto * u.cuerpo, letra = alto * u.letra * this.app.vista.h / (2 * Math.tan(cam.fov * Math.PI / 360)), k = Math.max(1, 12 / letra);
    s.scale.set(alto * s.material.map.userData.aspecto * k, alto * k, 1);
  }

  setRep(rep) {
    this.rep = rep;
    this.enlaces.forEach(e => this._construirEnlace(e));
    this._reconstruirElectrones();
  }
  setVer(k, v) {
    this.ver[k] = v;
    if (k === 'electrones') this._reconstruirElectrones();
    if (k === 'rotulos' || k === 'fuerza') this.enlaces.forEach(e => this._construirEnlace(e));
    if (k === 'nombres' || k === 'polaridad') { this.comps.forEach(c => this._quitarDecoracionComp(c)); this._refrescarEtiquetas(); }
    if (k === 'auto' && v) this.comps.forEach(c => { c.dormido = false; });
  }

  seleccionar(a) {
    this.sel = a;
    this.halo.visible = !!a;
  }

  _efectoElectron(desde, hasta) {
    const m = new THREE.Mesh(GEO.esferaB, MAT.electron);
    m.scale.setScalar(0.11);
    this.grupo.add(m);
    this.efectos.push({ m, desde, hasta, t: 0, dur: 0.9 });
  }

  /* ---------- ciclo ---------- */
  actualizar(dt) {
    this.t += dt; this._dt = dt;
    if (this.sucio) this._recomponer();
    const cam = this.app.camera;
    if (this.ver.auto) {
      for (const c of this.comps) if (!c.dormido && !c.fijo) this._relajar(c, this.pasosRelajar);
    }
    for (const a of this.atomos) {
      const r = this.radio(a);
      a.mesh.position.copy(a.p);
      a.mesh.scale.setScalar(r);
      a.lab.visible = this.ver.simbolos;
      if (a.lab.visible) {
        _d.subVectors(cam.position, a.p).normalize();
        a.lab.position.copy(a.p).addScaledVector(_d, r * 1.15 + 0.02);
        const alto = Math.max(0.3, Math.min(0.8, r * 1.2)) * achicaSimbolo(cam.position.distanceTo(a.p), r, 1.15 + 0.02 / r);
        const asp = a.lab.material.map.userData.aspecto || 1;
        a.lab.scale.set(alto * asp, alto, 1);
      }
      a.dlt.visible = this.ver.polaridad && Math.abs(a.qp) > 0.07;
      if (a.dlt.visible) this._posDelta(a, r, cam);
      this._posElectrones(a, r);
    }
    for (const e of this.enlaces) this._posEnlace(e, cam);
    for (const c of this.comps) {
      if (c.eti && this.nombresAbajo) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity; const cen = this.centroComp(c);
        c.atomos.forEach(a => { const r = this.radio(a); x0 = Math.min(x0, a.p.x - r); x1 = Math.max(x1, a.p.x + r); y0 = Math.min(y0, a.p.y - r); });
        c.eti.position.set((x0 + x1) / 2, y0 - 0.25, cen.z); this._nombreLegible(c.eti, cam);
      } else if (c.eti) {
        let ymax = -Infinity; const cen = this.centroComp(c);
        c.atomos.forEach(a => { ymax = Math.max(ymax, a.p.y + this.radio(a)); });
        c.eti.position.set(cen.x, ymax + 0.55, cen.z);
      }
      if (c.flecha) {
        this._posFlecha(c, cam);
      }
    }
    if (this.sel) {
      this.halo.position.copy(this.sel.p);
      this.halo.scale.setScalar(this.radio(this.sel) * 1.32 + 0.06);
    }
    for (let i = this.efectos.length - 1; i >= 0; i--) {
      const f = this.efectos[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      const s = k * k * (3 - 2 * k);
      f.m.position.copy(f.desde.p).lerp(f.hasta.p, s);
      f.m.position.y += Math.sin(Math.PI * s) * 0.5;
      if (k >= 1) { this.grupo.remove(f.m); this.efectos.splice(i, 1); }
    }
  }

  // La flecha del dipolo va al lado de la molécula, paralela a él, por fuera de los átomos y de sus signos δ: nunca los cruza ni
  // queda dentro de una esfera. Se elige el lado (visto desde la cámara) donde hay más lugar y no se cambia por poca diferencia.
  _posFlecha(c, cam) {
    const v = this.dipolo(c);
    if (v.length() < 0.12) { c.flecha.visible = false; return; }
    const cen = this.centroComp(c), dir = v.clone().normalize().negate(), hacia = new THREE.Vector3().subVectors(cam.position, cen).normalize();
    const lado = new THREE.Vector3().crossVectors(dir, hacia);
    if (lado.lengthSq() < 1e-4) lado.set(0, 1, 0).applyQuaternion(cam.quaternion); // se la mira de punta
    lado.normalize();
    let fw = -Infinity, bw = -Infinity; const sale = [-Infinity, -Infinity];
    const cuenta = (p, r, largo) => {
      _d.subVectors(p, cen); const s = _d.dot(lado), k = _d.dot(dir);
      sale[0] = Math.max(sale[0], s + r); sale[1] = Math.max(sale[1], -s + r);
      if (largo) { fw = Math.max(fw, k + r); bw = Math.max(bw, -k + r); }
    };
    for (const a of c.atomos) { cuenta(a.p, this.radio(a), true); if (a.dlt.visible) cuenta(a.dlt.position, 0.24, false); }
    for (const e of c.enlaces) if (e.rot && e.rot.visible) cuenta(e.rot.position, 0.24 * (this.app.letraSala || 1), false);
    // el nombre va arriba (o abajo, en algunas secciones) y, a igual espacio, se prefiere abajo y a la derecha de la pantalla
    const nombre = c.eti ? (this.nombresAbajo ? -1 : 1) : 0;
    _w.set(1, -1, 0).applyQuaternion(cam.quaternion);
    const costo = [1, -1].map((s, i) => sale[i] + 0.9 * Math.max(0, s * lado.y * nombre) - 0.12 * s * Math.sign(lado.dot(_w)));
    const antes = c.ladoFlecha, i = antes !== undefined && costo[antes] < costo[1 - antes] + 0.3 ? antes : costo[0] <= costo[1] ? 0 : 1;
    c.ladoFlecha = i;
    // largo: el de la molécula, sin pasarse; el centro, a la mitad de ella
    const L = Math.max(0.9, Math.min(2.4, (fw + bw) * 0.86)), medio = (fw - bw) / 2;
    const base = cen.clone().addScaledVector(lado, (i ? -1 : 1) * (sale[i] + AIRE_FLECHA));
    c.flecha.visible = true;
    ponerFlecha(c.flecha, base.clone().addScaledVector(dir, medio - L / 2), base.clone().addScaledVector(dir, medio + L / 2));
  }
  /** Para las pruebas: cuánto aire queda entre la flecha y la esfera más cercana de su molécula (negativo: la toca) */
  aireFlechas() {
    return this.comps.filter((c) => c.flecha && c.flecha.visible).map((c) => {
      const { c: cuerpo, p: punta } = c.flecha.userData, seg = (m) => { const q = new THREE.Vector3(0, m.scale.y / 2, 0).applyQuaternion(m.quaternion); return [m.position.clone().sub(q), m.position.clone().add(q)]; };
      const [ini] = seg(cuerpo), [, fin] = seg(punta), l = new THREE.Line3(ini, fin), q = new THREE.Vector3();
      return { nombre: c.nombre || c.formula, aire: Math.min(...c.atomos.map((a) => l.closestPointToPoint(a.p, true, q).distanceTo(a.p) - this.radio(a) - punta.scale.x)) };
    });
  }

  /* ---------- consultas ---------- */
  mallas() {
    const r = [];
    for (const a of this.atomos) r.push(a.mesh);
    for (const e of this.enlaces) e.g.traverse(m => { if (m.isMesh && !m.userData.punto && !m.userData.noTocar && m.visible) r.push(m); });
    return r;
  }
  caja() {
    const b = new THREE.Box3();
    const r = new THREE.Vector3();
    this.atomos.forEach(a => { r.setScalar(this.radio(a) + 0.4); b.expandByPoint(a.p.clone().add(r)); b.expandByPoint(a.p.clone().sub(r)); });
    return b;
  }

  geometria(a) {
    const cov = a.enl.filter(e => e.t === 'cov').length;
    const { lp, libres } = this.electrones(a);
    const dom = cov + lp + libres;
    if (cov === 0) return null;
    if (cov === 1) return 'Lineal';
    if (dom === 2) return 'Lineal';
    if (dom === 3) return cov === 3 ? 'Trigonal plana' : 'Angular';
    if (dom === 4) return cov === 4 ? 'Tetraédrica' : cov === 3 ? 'Piramidal trigonal' : 'Angular';
    if (dom === 5) return { 5: 'Bipirámide trigonal', 4: 'Balancín', 3: 'Forma de T', 2: 'Lineal' }[cov] || null;
    if (dom === 6) return { 6: 'Octaédrica', 5: 'Pirámide cuadrada', 4: 'Cuadrada plana' }[cov] || null;
    return null;
  }
  centro(c) {
    let mejor = null, k = -1;
    for (const a of c.atomos) {
      const n = a.enl.filter(e => e.t === 'cov').length;
      if (n > k || (n === k && a.s !== 'H' && (mejor.s === 'H' || (EL[a.s].en ?? 9) < (EL[mejor.s].en ?? 9)))) { mejor = a; k = n; }
    }
    return mejor;
  }

  infoComp(c) {
    const out = { formula: c.formula, formulaVis: c.formulaVis || c.formula, carga: c.carga || 0, nombre: c.nombre, rec: c.rec, n: c.atomos.length };
    out.masa = masaMolar(c.cuenta);
    out.cuenta = c.cuenta;
    const tipos = {};
    for (const e of c.enlaces) {
      let k;
      if (e.t === 'ion') k = 'iónico';
      else {
        const t = tipoEnlace(e.a.s, e.b.s);
        k = `covalente ${['simple', 'doble', 'triple'][e.o - 1]} ${t.tipo === 'apolar' ? 'apolar' : 'polar'}`;
      }
      const par = [e.a.s, e.b.s].sort().join('–');
      const kk = `${k} ${par}`;
      tipos[kk] = (tipos[kk] || 0) + 1;
    }
    out.enlaces = tipos;
    if (c.atomos.length === 2 && !c.ionica) out.geometria = 'Lineal';
    else if (c.atomos.length > 2 && !c.ionica) {
      const ce = this.centro(c);
      const g = this.geometria(ce);
      out.geometria = g ? `${g} (en torno al ${EL[ce.s].n.toLowerCase()})` : null;
    }
    if (c.atomos.length > 1) out.polar = c.ionica ? null : this.dipolo(c).length() > 0.12;
    out.incompleta = c.atomos.some(a => this.electrones(a).libres > 0);
    return out;
  }

  /* ---------- historial ---------- */
  serializar() {
    const idx = new Map(this.atomos.map((a, i) => [a, i]));
    return {
      atomos: this.atomos.map(a => ({ s: a.s, p: a.p.toArray().map(v => +v.toFixed(3)), f: a.fijo ? 1 : 0, qx: a.qx || 0 })),
      enlaces: this.enlaces.map(e => [idx.get(e.a), idx.get(e.b), e.o, e.t, e.red ? 1 : 0]),
    };
  }
  cargar(d) {
    this.limpiar();
    const A = d.atomos.map(x => this.agregarAtomo(x.s, new THREE.Vector3(...x.p), { fijo: !!x.f, qx: x.qx || 0 }));
    d.enlaces.forEach(([i, j, o, t, r]) => this.crearEnlace(A[i], A[j], o, t, { red: !!r }));
    this._recomponer();
    this.comps.forEach(c => { c.dormido = true; });
  }
  guardar() {
    this.historial.push(this.serializar());
    if (this.historial.length > PASOS_HISTORIAL) this.historial.shift();
    this.futuro = []; // un cambio nuevo cierra el camino de “rehacer”
  }
  deshacer() {
    const d = this.historial.pop();
    if (!d) return false;
    this.futuro.push(this.serializar());
    if (this.futuro.length > PASOS_HISTORIAL) this.futuro.shift();
    this.cargar(d);
    return true;
  }
  rehacer() {
    const d = this.futuro.pop();
    if (!d) return false;
    this.historial.push(this.serializar());
    if (this.historial.length > PASOS_HISTORIAL) this.historial.shift();
    this.cargar(d);
    return true;
  }
}
