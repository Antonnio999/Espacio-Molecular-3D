// Tema 4 · Estabilidad: octeto y dueto
// De fondo, la tabla periódica (períodos 1 a 4) con los electrones de valencia de cada elemento dibujados como puntos.
// Al elegir un elemento se ilumina solo el camino hasta el gas noble al que se parece; el resto se apaga.
// Adelante, el átomo (modelo de capas) pierde, gana o comparte electrones hasta quedar como ese gas noble.
// La animación va por pasos y con un compañero para cada electrón (cloro, sodio o hidrógeno): todo se dibuja según
// el instante que pide el reproductor, así se puede pausar, retroceder y cambiar la velocidad.
import * as THREE from 'three';
import { h, seccion, segmentado, cargaTexto, sub, reproductor, IC } from '../ui.js';
import { EL, porZ, esMetal, esNoble, electronesValencia, configuracion, porNivel, formulaTexto } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, cambiarTexto, flecha, ponerFlecha, lineaPuntos } from '../graficos.js';
import { crearPiezas } from '../piezas.js';
import { familia, NOMBRE_FAMILIA } from '../armar_tabla_textos.js';
import { PALETA, PALETA_SEGURA, TINTA } from './paleta_tabla.js';
import { EJ_CARBONO } from '../enlace_ejemplos.js';
import { letrero, texto } from './comun.js';
import { paletaElementos } from '../panel_lab.js';
import { suave } from './escenas/util.js';

const FILAS = 4;
const TILE = 2.0, PASO = 2.2;
const C_INT = '#8A97B0', C_PROPIO = '#1E5AA8', C_GANA = '#E0A200', C_COMP = '#18B4D8';
const C_ANILLO = '#E0A200', C_ANILLO_INT = '#AEB9CE';
const CLASE_BORDE = { metal: '#9AA9C4', metaloide: '#E0A040', nometal: '#6CC08C', noble: '#B38AD0' };
const NOBLES = [2, 10, 18, 36];
const NO_DISP = ['Ga']; // su ion (Ga³⁺) no queda igual a un gas noble: se deja fuera para no confundir

// energías de ionización en kJ/mol (CRC Handbook of Chemistry and Physics):
// [cuántos electrones pierde, la del último que pierde, la del siguiente]
const IONIZA = { Li: [1, 520, 7298], Na: [1, 496, 4562], K: [1, 419, 3052], Mg: [2, 1451, 7733], Ca: [2, 1145, 4912], Al: [3, 2745, 11577] };
const ORDINAL = ['', '1.er', '2.º', '3.er', '4.º'];
const miles = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ' ');
const DUR_ELECTRON = 3; // segundos que dura el viaje de cada electrón
const FY = -4.4, FZ = 1.5; // dónde va el grupo de átomos, delante de la tabla

const col = (e) => (e.g <= 2 ? e.g : e.g - 10);
const posFicha = (s) => { const e = EL[s]; return new THREE.Vector3((col(e) - 4.5) * PASO, (2.5 - e.p) * PASO, 0); };
const neutrones = (s) => Math.max(0, Math.round(EL[s].m) - EL[s].z);

// Qué hace cada elemento para parecerse a un gas noble
export function planOcteto(s) {
  const e = EL[s], z = e.z, ve = electronesValencia(s);
  if (esNoble(s)) return { modos: [], noble: s, k: 0, ve };
  if (esMetal(s)) { const nz = NOBLES.filter(n => n < z).pop() || 2; return { modos: ['pierde'], noble: porZ(nz).s, k: z - nz, ve }; }
  const nz = NOBLES.find(n => n >= z);
  const k = nz - z;
  if (s === 'H') return { modos: ['comparte', 'gana'], noble: 'He', k: 1, ve };
  if (s === 'B') return { modos: ['comparte'], noble: 'Ne', k: 3, ve, excepcion: true };
  if (ve === 4) return { modos: ['comparte'], noble: porZ(nz).s, k, ve };
  return { modos: ['gana', 'comparte'], noble: porZ(nz).s, k, ve };
}

/* ---------- fichas de la tabla de fondo ---------- */
const cacheTex = new Map();
function texFicha(s, fondo) {
  const clave = `${s}|${fondo}`;
  if (cacheTex.has(clave)) return cacheTex.get(clave);
  const e = EL[s], ve = electronesValencia(s) ?? 0;
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d');
  g.fillStyle = fondo; // el color de su familia, el mismo de Arma la tabla (la tinta oscura da contraste AA sobre todos)
  g.beginPath(); g.roundRect ? g.roundRect(6, 6, W - 12, W - 12, 26) : g.rect(6, 6, W - 12, W - 12); g.fill();
  g.lineWidth = 6; g.strokeStyle = CLASE_BORDE[e.clase] || '#C9D1DE'; g.stroke();
  g.fillStyle = TINTA; g.font = '800 30px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(String(e.z), 22, 18);
  g.textAlign = 'right'; g.fillText(`${ve} e⁻`, W - 22, 18);
  g.fillStyle = TINTA; g.font = '900 84px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, W / 2, 112);
  // electrones de valencia como en la notación de Lewis: primero uno por lado y luego en pares
  const tw = g.measureText(s).width;
  const rx = tw / 2 + 24, ry = 60;
  const lados = [[0, -ry], [rx, 0], [0, ry], [-rx, 0]];
  const n = s === 'He' ? 2 : ve;
  for (let i = 0; i < n; i++) {
    const L = s === 'He' ? 1 : i % 4, par = s === 'He' ? (i === 0 ? -1 : 1) : (i < 4 ? (n > 4 + L ? -1 : 0) : 1);
    const [x, y] = lados[L];
    const dx = L % 2 === 0 ? par * 13 : 0, dy = L % 2 === 1 ? par * 13 : 0;
    // cada punto lleva un halo blanco: se ve igual de claro sobre cualquier color de familia
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(W / 2 + x + dx, 112 + y + dy, 11.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1E5AA8'; g.beginPath(); g.arc(W / 2 + x + dx, 112 + y + dy, 8, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = TINTA; g.font = '800 25px Nunito, system-ui, sans-serif';
  g.fillText(e.n, W / 2, 196);
  g.fillStyle = TINTA; g.font = '800 22px Nunito, system-ui, sans-serif';
  g.fillText(`${e.z} p⁺ · ${neutrones(s)} n⁰ · ${e.z} e⁻`, W / 2, 228);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  cacheTex.set(clave, t);
  return t;
}

/* ---------- átomo en modelo de capas ---------- */
const LADOS = [90, 0, 270, 180];
const ORDEN_SLOT = [[0, -1], [1, -1], [2, -1], [3, -1], [0, 1], [1, 1], [2, 1], [3, 1]];
const radioCapa = (n) => 1.05 + (n - 1) * 0.82;
function angSlot(k, duo) {
  if (duo) return THREE.MathUtils.degToRad(k === 0 ? 0 - 13 : 0 + 13); // capa 1: el par queda a la derecha
  const [L, sg] = ORDEN_SLOT[k];
  return THREE.MathUtils.degToRad(LADOS[L] + sg * 13);
}
// altoEtq y corto: el letrero de los compañeros es más chico y dice solo el ion y sus electrones
function crearAtomo(g, s, centro, { escala = 1, rol = 'elegido', corto = false } = {}) {
  const A = { s, g: new THREE.Group(), q: 0, escala, corto, comparte: '', capas: [], ocupado: new Array(8).fill(null) };
  A.g.position.copy(centro); A.g.scale.setScalar(escala); g.add(A.g);
  const z = EL[s].z;
  const nuc = new THREE.Mesh(GEO.esfera, matColor('#E5484D', { emissive: new THREE.Color('#7A1015'), emissiveIntensity: 0.15 }));
  nuc.scale.setScalar(0.42); A.g.add(nuc);
  const tn = spriteTexto(`${z}+`, 0.36, { color: '#FFFFFF', contorno: 'rgba(120,16,20,0.9)', tam: 56, peso: 900, depthTest: false, orden: 18 });
  tn.userData.minPx = 13;
  A.g.add(tn);
  const niv = porNivel(configuracion(z));
  A.nCapas = niv.length;
  niv.forEach((cant, k) => {
    const n = k + 1, r = radioCapa(n), valencia = n === niv.length;
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(r, valencia ? 0.05 : 0.03, 8, 120), new THREE.MeshBasicMaterial({ color: valencia ? C_ANILLO : C_ANILLO_INT, transparent: true, opacity: valencia ? 0.95 : 0.8 }));
    const halo = new THREE.Mesh(new THREE.RingGeometry(r - 0.2, r + 0.2, 90), new THREE.MeshBasicMaterial({ color: C_ANILLO, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    halo.position.z = -0.05;
    anillo.userData.propio = halo.userData.propio = true; A.g.add(anillo, halo);
    const capa = { n, r, anillo, halo, el: [] };
    A.capas.push(capa);
    if (valencia && !esNoble(s)) {
      A.capaVal = capa;
      for (let i = 0; i < cant; i++) ponerEnSlot(A, i);
    } else {
      const mat = matColor(valencia ? C_PROPIO : C_INT);
      for (let i = 0; i < cant; i++) { const m = new THREE.Mesh(GEO.esferaB, mat); m.scale.setScalar(0.13); m.userData.e = true; A.g.add(m); capa.el.push({ m, f: (i / cant) * Math.PI * 2 + k * 0.5 }); }
      if (valencia) A.capaVal = capa;
    }
  });
  A.g.userData.atomo = { rol, s, radios: A.capas.map(c => c.r) };
  A.etq = letrero('', corto ? 0.46 / escala : 0.56); A.g.add(A.etq);
  A.etq.position.set(0, radioCapa(A.nCapas) + 0.75, 0);
  A.etq.userData.prio = corto ? 1 : 2;
  ponerEtiqueta(A);
  return A;
}
const localSlot = (A, k) => { const a = angSlot(k, A.capaVal.n === 1); return new THREE.Vector3(Math.cos(a) * A.capaVal.r, Math.sin(a) * A.capaVal.r, 0); };
function ponerEnSlot(A, k) {
  const m = new THREE.Mesh(GEO.esferaB, matColor(C_PROPIO));
  m.scale.setScalar(0.14); m.position.copy(localSlot(A, k)); m.userData.e = true;
  A.g.add(m);
  A.ocupado[k] = m;
}
function ponerEtiqueta(A) {
  const s = A.s, z = EL[s].z, e = z - A.q;
  const nom = A.q ? `${s}${cargaTexto(A.q)}` : s;
  const extra = A.comparte ? ` · ${A.comparte}` : '';
  const t = A.corto ? `${nom} · ${e} e⁻` : `${nom} · ${z} p⁺ · ${neutrones(s)} n⁰ · ${e} e⁻${extra}`;
  if (t === A.txt) return;
  A.txt = t;
  cambiarTexto(A.etq, t, { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });
}
function liberarAtomo(A) {
  A.g.traverse(o => { if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } if (o.isSprite) o.material.dispose(); });
  A.g.removeFromParent();
}

/* ---------- modo ---------- */
export function octeto(app, grupo) {
  const st = { s: 'Na', modo: 'pierde', ej: 'ch4', t: 0, an: null, clave: '', vista: '', cajas: {}, fichas: new Map(), flechas: [] };
  const P = crearPiezas(app);
  const raiz = new THREE.Group(); grupo.add(raiz);
  const frenteCamara = new THREE.Vector3(0, 0.06, 1);
  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // la tabla del fondo se lee de frente: el giro tiene tope
  // tabla de fondo
  const tabla = new THREE.Group(); tabla.position.set(0, 4.3, -2.2); tabla.userData.tabla = true; raiz.add(tabla);
  const geoF = new THREE.PlaneGeometry(TILE, TILE);
  const geoBorde = new THREE.PlaneGeometry(TILE + 0.22, TILE + 0.22);
  for (let z = 1; z <= 36; z++) {
    const e = porZ(z);
    if (e.p > FILAS || (e.g >= 3 && e.g <= 12)) continue;
    // una caja fina (0,08 de espesor) del color de su familia: por detrás se ve la caja, sin letras al revés;
    // la ficha con las letras es un plano pegado solo a la cara de adelante
    const fam = (document.documentElement.dataset.tema === 'daltonismo' ? PALETA_SEGURA : PALETA).serie[NOMBRE_FAMILIA[familia(e.z)]] || '#D5DBE3';
    const matCaja = P.guardar(new THREE.MeshStandardMaterial({ color: fam, roughness: 0.6, metalness: 0.05, transparent: true }));
    const matFrente = new THREE.MeshBasicMaterial({ map: texFicha(e.s, fam), transparent: true, toneMapped: false });
    const frenteF = new THREE.Mesh(geoF, matFrente); frenteF.position.z = 0.045;
    const m = new THREE.Group(); m.add(P.caja(TILE, TILE, 0.08, 0.03, matCaja), frenteF);
    m.position.copy(posFicha(e.s));
    const borde = new THREE.Mesh(geoBorde, new THREE.MeshBasicMaterial({ color: '#E0A200', transparent: true, opacity: 0 }));
    borde.position.copy(m.position).add(new THREE.Vector3(0, 0, -0.06));
    tabla.add(borde, m);
    st.fichas.set(e.s, { m, mats: [matCaja, matFrente], borde, base: m.position.clone() });
  }
  // encabezados: el número del grupo A es la cantidad de electrones de valencia
  ['1A', '2A', '3A', '4A', '5A', '6A', '7A', '8A'].forEach((t, i) => {
    const s1 = spriteTexto(t, 0.62, { color: '#17202E', tam: 52, peso: 900, contorno: '#FFFFFF' });
    s1.position.set((i + 1 - 4.5) * PASO, 2.5 * PASO - 0.62, 0.05);
    const s2 = spriteTexto(i === 7 ? '8 e⁻ (He: 2)' : `${i + 1} e⁻`, 0.4, { color: '#1E5AA8', tam: 40, peso: 800, contorno: '#FFFFFF' });
    s2.position.set((i + 1 - 4.5) * PASO, 2.5 * PASO - 1.12, 0.05);
    tabla.add(s1, s2);
  });
  const geoTotal = [geoF, geoBorde];

  // átomos adelante
  const frente = new THREE.Group(); frente.position.set(0, FY, FZ); raiz.add(frente);
  const flechaCentro = spriteTexto('→', 1.3, { color: '#7A8499', tam: 80, peso: 900, contorno: '#FFFFFF' });
  const flechaTxt = spriteTexto('se parece a', 0.42, { color: '#5B667A', tam: 44, peso: 800, contorno: '#FFFFFF' }); flechaTxt.position.y = 0.95;
  frente.add(flechaCentro, flechaTxt);
  const visto = spriteTexto('', 0.52, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.97)', borde: '#8FD0A8', tam: 44, peso: 900, padding: 16, depthTest: false, orden: 21 });
  visto.visible = false; visto.userData.prio = 2; frente.add(visto);

  // panel
  const pasos = h('div', { class: 'oct-pasos' });
  const cuenta = h('div', { class: 'oct-cuenta' });
  const modos = h('div');
  const relato = h('div', { class: 'resultado', hidden: true, 'aria-live': 'polite' });
  const porque = h('div', { class: 'resultado t-apolar oct-porque', hidden: true });
  const rep = reproductor({ pasos: [{ t: 'Cómo parte', dur: 3 }], accion: { texto: 'Ver qué pasa con sus electrones', icono: IC.play } });
  const paleta = paletaElementos((s) => elegir(s), { filas: FILAS, transicion: false, desactivar: NO_DISP, sel: st.s });
  app.panel.append(
    texto('Los <b>gases nobles</b> (grupo 8A) casi no reaccionan: su última capa está llena, con <b>8 electrones</b> (octeto) o <b>2</b> en el helio (dueto). Los demás átomos <b>pierden, ganan o comparten</b> electrones de valencia hasta quedar con la misma cantidad de electrones que el gas noble más cercano. Los átomos no <i>quieren</i> completar su capa: se unen porque juntos quedan con menos energía que separados.'),
    seccion('Elija un elemento', paleta, texto('Atrás, en la tabla, cada punto azul es un electrón de valencia. Fíjese: el número del grupo A es la cantidad de puntos.', 'suave')),
    seccion('¿Qué le pasa?', pasos, modos, h('div', { 'data-dock': '' }, rep), relato, porque),
    seccion('Antes y después', cuenta),
    h('p', { class: 'ptxt suave', html: `<span style="color:${C_PROPIO}">●</span> electrón propio · <span style="color:${C_GANA}">●</span> ganado · <span style="color:${C_COMP}">●</span> compartido · anillo amarillo: capa de valencia` }),
  );

  function limpiarFrente() {
    const an = st.an;
    if (an) {
      an.trans.forEach(v => { v.m.removeFromParent(); v.etq.removeFromParent(); v.etq.material.dispose(); v.puntos.removeFromParent(); v.estela.forEach(x => x.removeFromParent()); });
      an.comps.forEach(liberarAtomo);
      an.hs.forEach(H => { H.g.traverse(o => { if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } if (o.isSprite) o.material.dispose(); }); H.g.removeFromParent(); });
    }
    [st.A, st.N].forEach(A => { if (A) liberarAtomo(A); });
    st.flechas.forEach(f => tabla.remove(f)); st.flechas = [];
    st.A = st.N = st.an = null;
  }

  const ejC = () => EJ_CARBONO.find((e) => e.id === st.ej) || EJ_CARBONO[0];
  const conEjemplos = () => st.s === 'C' && st.modo === 'comparte'; // el carbono comparte con distintos socios
  function elegir(s, modo, ej) {
    const plan = planOcteto(s);
    if (s !== st.s) st.ej = 'ch4';
    if (ej) st.ej = ej;
    st.s = s; st.plan = plan;
    st.modo = modo && plan.modos.includes(modo) ? modo : plan.modos[0] || null;
    limpiarFrente();
    // camino en la tabla: del elemento al gas noble, contando de a un electrón
    const z0 = EL[s].z, z1 = EL[plan.noble].z, paso = z1 >= z0 ? 1 : -1;
    const camino = []; for (let z = z0; z !== z1 + paso; z += paso) camino.push(porZ(z).s);
    st.fichas.forEach((f, k) => {
      const en = camino.includes(k);
      f.mats.forEach((x) => { x.opacity = en ? 1 : 0.22; });
      f.m.position.z = f.base.z + (en ? 0.5 : 0);
      f.m.scale.setScalar(en ? 1.06 : 1);
      f.borde.position.z = f.m.position.z - 0.06; f.borde.scale.setScalar(en ? 1.06 : 1);
      f.borde.material.opacity = k === s ? 1 : k === plan.noble && k !== s ? 0.9 : 0;
      f.borde.material.color.set(k === s ? '#E0A200' : '#7A3E9D');
    });
    for (let i = 0; i + 1 < camino.length; i++) {
      const a = st.fichas.get(camino[i]).m.position, b = st.fichas.get(camino[i + 1]).m.position;
      const d = b.clone().sub(a); const L = d.length(); d.normalize();
      const falta = plan.excepcion && i >= plan.k; // el boro no alcanza: le faltan 2
      const fl = flecha(falta ? '#B5BDCB' : paso < 0 ? '#C8323C' : '#1F9E4D', 0.06);
      ponerFlecha(fl, a.clone().addScaledVector(d, Math.min(1.05, L * 0.3)).setZ(0.85), b.clone().addScaledVector(d, -Math.min(1.05, L * 0.3)).setZ(0.85));
      const et = spriteTexto(falta ? 'falta' : paso < 0 ? '−1 e⁻' : '+1 e⁻', 0.46, { color: falta ? '#7A8499' : paso < 0 ? '#B23A1E' : '#1F7A45', fondo: 'rgba(255,255,255,0.95)', borde: falta ? '#C9D1DE' : paso < 0 ? '#F0A07A' : '#8FD0A8', tam: 42, peso: 900, padding: 12, depthTest: false, orden: 19 });
      et.position.copy(a.clone().lerp(b, 0.5)).setZ(1.1).add(new THREE.Vector3(0, 0.62, 0)); // sobre la flecha, sin tocarla
      tabla.add(fl, et); st.flechas.push(fl, et);
    }
    // átomo y gas noble
    const rA = radioCapa(porNivel(configuracion(EL[s].z)).length), rN = radioCapa(porNivel(configuracion(EL[plan.noble].z)).length);
    const sep = Math.max(rA, rN) + 2.4;
    st.A = crearAtomo(frente, s, new THREE.Vector3(esNoble(s) ? 0 : -sep, 0, 0));
    if (!esNoble(s)) st.N = crearAtomo(frente, plan.noble, new THREE.Vector3(sep, 0, 0), { rol: 'noble' });
    // con átomos que llegan a compartir, el letrero del átomo sube para no quedar tapado
    if (st.modo === 'comparte') st.A.etq.position.y = rA + 2.3;
    armarEscena(rA, rN, sep);
    paleta.poner([s]);
    pintarModos();
    pintarPanel();
    st.clave = ''; st.vista = '';
    app.anuncio.quitarGuia();
    relato.hidden = porque.hidden = true;
    if (esNoble(s)) rep.reiniciar();
    else rep.configurar([
      { t: 'Cómo parte', dur: 3 },
      { t: st.modo === 'comparte' ? 'Comparten electrones' : 'El electrón se mueve', dur: DUR_ELECTRON * st.an.trans.length },
      { t: 'La capa nueva', dur: 3.5 },
      { t: 'Como el gas noble', dur: 5 },
    ]);
    rep.querySelectorAll('button').forEach(b => { b.disabled = esNoble(s); });
  }

  // compañeros, electrones que viajan y los recuadros que la cámara debe mostrar en cada momento
  function armarEscena(rA, rN, sep) {
    const s = st.s, plan = st.plan, A = st.A;
    const R = Math.max(rA, rN);
    const caja = (x0, y0, x1, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    const ancho = esNoble(s) ? 8.9 : Math.max(8.9, sep + R + 0.2);
    st.cajas = { vista: caja(-ancho, Math.min(-8.1, FY - R - 1.6), ancho, 9.5, -2.2, 1.9) };
    if (esNoble(s)) return;

    const share = st.modo === 'comparte', n = share ? 0 : plan.k;
    const an = st.an = { sep, comps: [], hs: [], trans: [] };
    const escala = n === 1 ? 0.85 : n === 2 ? 0.68 : 0.55, rC = radioCapa(3) * escala, hueco = 2 * rC + 1;
    const companero = st.modo === 'pierde' ? 'Cl' : 'Na';
    for (let j = 0; j < n; j++) an.comps.push(crearAtomo(frente, companero, new THREE.Vector3(0, ((n - 1) / 2 - j) * hueco, 0), { escala, rol: 'companero', corto: true }));

    if (st.modo === 'pierde') {
      const llenos = A.ocupado.map((o, k) => (o ? k : -1)).filter(k => k >= 0).reverse();
      an.comps.forEach((C, j) => {
        const k = llenos[j], libre = C.ocupado.findIndex(o => !o);
        nuevoViaje(an, { m: A.ocupado[k], de: A, desde: localSlot(A, k), a: C, hasta: localSlot(C, libre), color: C_GANA, dice: `e⁻ pasa al ${EL[C.s].n.toLowerCase()}` });
      });
    } else if (st.modo === 'gana') {
      const libres = [...Array(A.capaVal.n === 1 ? 2 : 8).keys()].filter(i => !A.ocupado[i]);
      an.comps.forEach((C, j) => {
        const k = C.ocupado.findIndex(o => o);
        nuevoViaje(an, { m: C.ocupado[k], de: C, desde: localSlot(C, k), a: A, hasta: localSlot(A, libres[j]), color: C_GANA, dice: `e⁻ pasa al ${EL[s].n.toLowerCase()}` });
      });
    } else {
      // comparte: llegan átomos de hidrógeno y cada uno pone un electrón que queda en pareja
      const duo = A.capaVal.n === 1, lados = [];
      if (duo) lados.push(1);
      else for (let L = 0; L < 4 && lados.length < plan.k; L++) if (A.ocupado[L] && !A.ocupado[L + 4]) lados.push(L);
      const r = A.capaVal.r;
      // quién llega, de qué lado y cuántos electrones comparte (el carbono tiene 4 ejemplos; los demás, hidrógenos)
      const socios = s === 'C' ? ejC().socios.map((x) => ({ ...x })) : lados.map((L) => ({ s: 'H', e: 1, lado: L }));
      socios.forEach((so) => {
        const L = so.lado;
        const ang = duo ? 0 : THREE.MathUtils.degToRad(LADOS[L]);
        const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
        const rS = so.s === 'H' ? 0.42 : so.s === 'O' ? 0.5 : so.s === 'Cl' ? 0.62 : 0.52;
        const H = { g: new THREE.Group(), j: an.trans.length, lejos: dir.clone().multiplyScalar(r + 2.2 + rS - 0.42), cerca: dir.clone().multiplyScalar(r + 0.75 + (rS - 0.42) * 0.8) };
        const esf = new THREE.Mesh(GEO.esfera, so.s === 'H' ? matColor('#F2F2F2') : matElemento(so.s)); esf.scale.setScalar(rS); H.g.add(esf);
        const claro = so.s === 'H';
        const tH = spriteTexto(so.s, 0.4 * (rS / 0.42) ** 0.5, { color: claro ? TINTA : '#FFFFFF', contorno: claro ? '#FFFFFF' : 'rgba(20,28,42,0.82)', tam: 56, peso: 900, depthTest: false, orden: 19 }); tH.userData.minPx = 13; H.g.add(tH);
        const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.9 + (rS - 0.42), 0.025, 6, 60), new THREE.MeshBasicMaterial({ color: C_ANILLO_INT })); anillo.userData.propio = true; H.g.add(anillo);
        frente.add(H.g); an.hs.push(H);
        // un electrón por cada par que comparte (el segundo de un enlace doble queda en el lado vecino)
        for (let q = 0; q < so.e; q++) {
          const m = new THREE.Mesh(GEO.esferaB, matColor(C_PROPIO)); m.userData.e = true;
          const slot = duo ? 1 : q === 0 ? L + 4 : ((L + 1) % 4) + 4;
          nuevoViaje(an, { m, de: H, desde: dir.clone().multiplyScalar(-0.9), a: A, hasta: localSlot(A, slot), color: C_COMP, dice: 'e⁻ compartido', compartido: true });
        }
      });
    }

    // cómo queda el átomo al final
    const e = EL[s].z - (st.modo === 'pierde' ? plan.k : st.modo === 'gana' ? -plan.k : 0);
    an.final = porNivel(configuracion(e));
    const noblecito = EL[plan.noble].n.toLowerCase();
    const txt = share
      ? (plan.excepcion ? 'Queda con 6 e⁻ alrededor: excepción' : `Cuenta ${s === 'H' ? 2 : 8} e⁻ en su última capa, como el ${noblecito} ✓`)
      : `Igual que el ${noblecito}: ${an.final.join(' · ')} ✓`;
    cambiarTexto(visto, txt, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.97)', borde: '#8FD0A8', tam: 44, peso: 900, padding: 16 });

    // durante la animación: solo los átomos (la tabla se esconde)
    const col = n ? (n - 1) * hueco / 2 + rC : 0;
    const molecula = share ? A.capaVal.r + 1.65 : rA, partida = share ? A.capaVal.r + 3.15 : rA; // hasta donde llegan los H que esperan
    an.X = Math.max(R + rC + 1.4, 6.2);
    const bajo = Math.max(R, col, partida), alto = Math.max(share ? rA + 4.1 : rA + 1.25, rN + 1.25, col + 0.6);
    st.cajas.anim = caja(-an.X - Math.max(partida, 3.4), FY - bajo - 0.5, an.X + Math.max(rN, 3.4), FY + alto, FZ - 0.5, FZ + 0.9);
    // y al final, el ion (o la molécula) junto al gas noble
    const rFin = share ? molecula : radioCapa(an.final.length);
    an.X4 = Math.max((rFin + rN) / 2 + 0.8, 4.4);
    an.yVisto = -Math.max(share ? molecula : rA, rN) - 0.75;
    st.cajas.junto = caja(-an.X4 - Math.max(rFin, 3.6), FY + an.yVisto - 0.5, an.X4 + Math.max(rN, 3.6), FY + Math.max(share ? rA + 4.1 : rA + 1.25, rN + 1.25), FZ - 0.5, FZ + 0.9);
  }
  // un electrón con su camino, su estela y su rótulo
  function nuevoViaje(an, v) {
    v.m.removeFromParent(); v.m.userData.viaja = true; frente.add(v.m);
    v.matIni = v.m.material; v.matFin = matColor(v.color, { emissive: new THREE.Color(v.color), emissiveIntensity: 0.35 });
    const brillo = matColor(v.color, { emissive: new THREE.Color(v.color), emissiveIntensity: 0.6, transparent: true, opacity: 0.45 });
    v.estela = [0.11, 0.085, 0.06].map(r => { const o = new THREE.Mesh(GEO.esferaB, brillo); o.scale.setScalar(r); o.visible = false; frente.add(o); return o; });
    v.puntos = lineaPuntos(22, v.color, 0.04); v.puntos.visible = false; frente.add(v.puntos);
    v.etq = spriteTexto(v.dice, 0.48, { color: '#5B4300', fondo: '#FFF7DB', borde: '#E0A200', tam: 44, peso: 900, padding: 12, depthTest: false, orden: 22 });
    v.etq.visible = false; v.etq.userData.prio = 3; frente.add(v.etq);
    an.trans.push(v);
  }

  function pintarModos() {
    const plan = st.plan;
    modos.innerHTML = '';
    if (plan.modos.length < 2 && !conEjemplos()) return;
    const nombres = { pierde: 'Pierde', gana: 'Gana (ion)', comparte: 'Comparte (molécula)' };
    if (plan.modos.length >= 2) modos.append(segmentado(plan.modos.map(m => [m, nombres[m]]), st.modo, (v) => elegir(st.s, v)));
    if (conEjemplos()) modos.append(h('p', { class: 'ptxt suave' }, 'Ejemplo de carbono:'), segmentado(EJ_CARBONO.map((e) => [e.id, e.f]), st.ej, (v) => elegir('C', 'comparte', v)));
  }
  function pintarPanel(fin = false) {
    const s = st.s, E = EL[s], plan = st.plan, N = EL[plan.noble];
    const nobleTxt = `el ${N.n.toLowerCase()} (${plan.noble})`;
    const total = E.z, objetivo = N.z;
    let html = `<ol class="oct-lista"><li><b>${E.n}</b> tiene <b>${plan.ve} ${plan.ve === 1 ? 'electrón' : 'electrones'} de valencia</b> (los puntos de su ficha) y ${total} electrones en total.</li>`;
    if (esNoble(s)) html += `<li>Es un gas noble: su última capa ya está llena (${s === 'He' ? '2 electrones: dueto' : '8 electrones: octeto'}). <b>Así ya es estable:</b> rara vez gana, pierde o comparte electrones. Por eso casi no reacciona.</li>`;
    else if (st.modo === 'pierde') html += `<li>El gas noble más cercano es ${nobleTxt}, con ${objetivo} electrones. <b>Perder ${plan.k}</b> requiere mucha menos energía que ganar ${8 - plan.ve}.</li><li>Al perder ${plan.k} ${plan.k > 1 ? 'electrones' : 'electrón'} queda como el ion <b>${s}${cargaTexto(plan.k)}</b>: ${objetivo} electrones, igual que ${nobleTxt}. Sigue teniendo ${total} protones: sigue siendo ${E.n.toLowerCase()}.</li>`;
    else if (st.modo === 'gana') html += `<li>El gas noble más cercano es ${nobleTxt}, con ${objetivo} electrones. ${plan.k > 1 ? 'Le faltan' : 'Le falta'} <b>${plan.k}</b>: puede <b>${plan.k > 1 ? 'recibirlos' : 'recibirlo'}</b>, por ejemplo, de un metal.</li><li>Queda como el ion <b>${s}${cargaTexto(-plan.k)}</b>, con ${objetivo} electrones como ${nobleTxt}.</li>`;
    else if (plan.excepcion) html += `<li>El boro tiene solo 3 electrones de valencia: los <b>comparte</b> con 3 átomos (como en el BH₃ o el BF₃).</li><li>Queda con <b>6 electrones</b> a su alrededor, no 8: es una <b>excepción</b> a la regla del octeto.</li>`;
    else html += `<li>El gas noble más cercano es ${nobleTxt}. ${plan.k > 1 ? 'Le faltan' : 'Le falta'} <b>${plan.k}</b> ${plan.k > 1 ? 'electrones: los completa' : 'electrón: lo completa'} <b>compartiendo</b> ${plan.k} ${plan.k > 1 ? 'pares' : 'par'} con otros átomos (${s === 'C' ? `aquí, en el ${ejC().nombre} ${sub(ejC().f)}: ${ejC().nota}` : `aquí, con ${plan.k} hidrógeno${plan.k > 1 ? 's' : ''}`}).</li><li>Así cuenta ${s === 'H' ? '2 electrones a su alrededor (dueto), como el helio' : `8 electrones a su alrededor (octeto), como ${nobleTxt}`}. No queda con carga: forma enlaces covalentes.</li>`;
    html += '</ol>';
    pasos.innerHTML = html;
    // cuenta de partículas: antes, después y el gas noble
    const despues = st.modo === 'pierde' ? total - plan.k : st.modo === 'gana' ? total + plan.k : total;
    const carga = st.modo === 'pierde' ? plan.k : st.modo === 'gana' ? -plan.k : 0;
    const capas = (ne) => porNivel(configuracion(ne)).join(', ');
    const filaN = esNoble(s) ? '' : `<tr><td>${N.n}</td><td>${N.z}</td><td>${N.z}</td><td>${capas(N.z)}</td></tr>`;
    const filaD = esNoble(s) ? '' : st.modo === 'comparte'
      ? `<tr class="${fin ? 'ok' : ''}"><td>${E.n} en ${s === 'H' ? 'H₂' : s === 'C' ? sub(ejC().f) : sub(formulaTexto({ [s]: 1, H: plan.k }))}</td><td>${total}</td><td>${total} + ${plan.k} compart.</td><td>${plan.excepcion ? '6 en la última' : s === 'H' ? '2 (dueto)' : '8 en la última'}</td></tr>`
      : `<tr class="${fin ? 'ok' : ''}"><td>Ion ${s}${cargaTexto(carga)}</td><td>${total}</td><td>${despues}</td><td>${capas(despues)}</td></tr>`;
    cuenta.innerHTML = `<table class="tablita"><thead><tr><th></th><th>p⁺</th><th>e⁻</th><th>e⁻ por capa</th></tr></thead><tbody><tr><td>${E.n} (neutro)</td><td>${total}</td><td>${total}</td><td>${capas(total)}</td></tr>${filaD}${filaN}</tbody></table>`;
  }

  /* ---------- lo que se cuenta en cada paso ---------- */
  const TITULOS = () => ['Cómo parte', st.modo === 'comparte' ? 'Comparten electrones' : 'El electrón se mueve', 'La capa nueva', 'Como el gas noble'];
  function frase(paso) {
    const s = st.s, E = EL[s], plan = st.plan, N = EL[plan.noble].n.toLowerCase(), k = plan.k;
    const electrones = (n) => `${n} ${n === 1 ? 'electrón' : 'electrones'}`;
    const carga = st.modo === 'pierde' ? k : -k;
    if (paso === 0) {
      const parte = `${E.n}: ${electrones(plan.ve)} en su última capa.`;
      if (st.modo === 'pierde') return `${parte} Le ${plan.ve > 1 ? 'sobran' : 'sobra'} ${plan.ve} para parecerse al ${N}.`;
      if (plan.excepcion) return `${parte} Puede compartir los 3, pero no le alcanza para llegar a 8.`;
      return `${parte} Le ${k > 1 ? 'faltan' : 'falta'} ${k} para parecerse al ${N}.`;
    }
    if (paso === 1) {
      if (st.modo === 'pierde') return k > 1 ? 'Cada electrón pasa a un átomo de cloro distinto, que tiene un lugar libre en su última capa.' : 'El electrón pasa a un átomo de cloro, que tiene un lugar libre en su última capa.';
      if (st.modo === 'gana') return k > 1 ? `Cada uno de los ${k} átomos de sodio le entrega su electrón.` : 'Un átomo de sodio le entrega su electrón.';
      if (s === 'C') return `${ejC().nota} Cada electrón que llega queda en pareja con uno del carbono: los dos átomos lo comparten.`;
      return `${k > 1 ? 'Cada hidrógeno se acerca' : 'Un hidrógeno se acerca'} y su electrón queda en pareja con uno del ${E.n.toLowerCase()}: los dos átomos lo comparten.`;
    }
    if (paso === 2) {
      if (st.modo === 'comparte') return plan.excepcion ? 'Ahora tiene 6 electrones a su alrededor: el boro es una excepción.' : `Ahora cuenta ${electrones(s === 'H' ? 2 : 8)} a su alrededor, contando los compartidos.`;
      return `Ahora su última capa tiene ${st.an.final[st.an.final.length - 1]}: queda <b>${s}${cargaTexto(carga)}</b> (${E.z} protones, ${E.z - carga} electrones).`;
    }
    if (st.modo === 'comparte') return plan.excepcion ? `Con 6 electrones no llega a ser como el ${N}.` : `Cuenta en su última capa los mismos electrones que el ${N}, pero sigue siendo ${E.n.toLowerCase()}, ahora en una molécula.`;
    return `Mismos electrones que el ${N}, distinto núcleo: <b>${s}${cargaTexto(carga)}</b> no es ${N}.`;
  }
  function porQue() {
    const plan = st.plan;
    if (st.modo === 'comparte') {
      return `<b>¿Por qué queda estable?</b><p>${plan.excepcion ? 'El boro queda con solo 6 electrones alrededor: por eso sus compuestos suelen reaccionar para recibir más.' : st.s === 'H' ? 'Con 2 electrones su primera capa está completa: otro electrón tendría que ubicarse más lejos del núcleo.' : 'Con 8 electrones en la última capa, agregar otro requiere mucha energía.'}</p><p class="suave">Aclaración: los átomos no <i>quieren</i> completar su capa. La molécula es estable sobre todo porque los dos núcleos atraen a la vez el par compartido.</p>`;
    }
    const aclara = '<p class="suave">Aclaración: los átomos no <i>quieren</i> completar su capa. El compuesto es estable sobre todo porque los iones de carga contraria se atraen.</p>';
    if (st.modo === 'gana') return `<b>¿Por qué queda estable?</b><p>Otro electrón más tendría que ubicarse en una capa nueva, más lejos del núcleo.</p>${aclara}`;
    const d = IONIZA[st.s];
    let barras = '';
    if (d) {
      const [n, ultimo, sig] = d;
      const fila = (t, v, clase) => `<div class="ei-fila ${clase}"><span>${t}</span><b>${miles(v)} kJ/mol</b><span class="ei-barra"><i style="width:${Math.max(3, Math.round(v / sig * 100))}%"></i></span></div>`;
      barras = `<p>Energía necesaria para sacar un electrón:</p>${fila(`El ${ORDINAL[n]} (lo pierde)`, ultimo, '')}${fila(`El ${ORDINAL[n + 1]} (el siguiente)`, sig, 'alta')}<p class="suave">Valores del CRC Handbook of Chemistry and Physics.</p>`;
    }
    return `<b>¿Por qué queda estable?</b><p>Con la última capa llena, sacar otro electrón cuesta muchísimo más. Por eso el ion se queda así.</p>${barras}${aclara}`;
  }
  // el texto del paso va en el cartel de arriba y en el panel
  function contar(e) {
    const paso = e.nuevo ? -1 : e.paso;
    const clave = `${paso}|${e.fin}`;
    if (clave === st.clave) return;
    const antes = st.clave;
    st.clave = clave;
    relato.hidden = paso < 0;
    porque.hidden = paso !== 3;
    pintarPanel(paso === 3);
    if (paso < 0) { if (antes) app.anuncio.quitarGuia(); return; }
    const dice = frase(paso), why = paso === 3 ? porQue() : '';
    relato.innerHTML = `<b>Paso ${paso + 1} de 4 · ${TITULOS()[paso]}</b><p>${dice}</p>`;
    porque.innerHTML = why;
    app.anuncio.guia(dice, why);
  }

  function encuadrar(nombre) {
    if (st.vista === nombre) return;
    st.vista = nombre;
    app.encuadrarLibre(st.cajas[nombre], frenteCamara);
  }

  /* ---------- la escena en el instante que pide el reproductor ---------- */
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _color = new THREE.Color();
  const lugar = (quien, local, out) => out.copy(quien.g.position).addScaledVector(local, quien.g.scale.x);
  function dibujar(e) {
    const an = st.an, A = st.A, N = st.N;
    if (!an) { flechaCentro.visible = flechaTxt.visible = visto.visible = false; tabla.visible = true; encuadrar('vista'); return; }
    const paso = e.nuevo ? -1 : e.paso, k = e.k, t = e.nuevo ? 0 : e.t;
    const vista = e.nuevo || e.fin;
    encuadrar(vista ? 'vista' : paso < 3 ? 'anim' : 'junto');
    tabla.visible = flechaCentro.visible = flechaTxt.visible = vista;
    const X = vista ? an.sep : paso < 3 ? THREE.MathUtils.lerp(an.sep, an.X, suave(t)) : THREE.MathUtils.lerp(an.X, an.X4, suave(k / 0.3));
    A.g.position.x = -X; N.g.position.x = X;
    if (st.modo === 'comparte') A.etq.position.y = A.capaVal.r + (vista ? 2.3 : 3.6);

    // los compañeros están solo mientras pasan los electrones
    const fuera = paso < 3 ? 0 : suave(k / 0.25);
    an.comps.forEach(C => { C.g.visible = !vista && fuera < 1; C.g.scale.setScalar(C.escala * Math.max(0.001, 1 - fuera)); });
    const avance = (j) => Math.min(1, Math.max(0, (t - 3 - DUR_ELECTRON * j) / DUR_ELECTRON)); // del viaje j, de 0 a 1
    an.hs.forEach((H, j) => {
      H.g.visible = !e.nuevo;
      H.g.position.copy(A.g.position).add(_a.lerpVectors(H.lejos, H.cerca, suave(avance(H.j ?? j) / 0.4)));
    });

    [A, ...an.comps].forEach(x => { x.q = 0; });
    let compartidos = 0;
    an.trans.forEach((v, j) => {
      const u = avance(j), sale = v.compartido ? 0.45 : 0.15, dura = v.compartido ? 0.4 : 0.65;
      const lineal = Math.min(1, Math.max(0, (u - sale) / dura)), a = suave(lineal);
      if (lineal >= 1) { if (v.compartido) compartidos++; else { v.de.q++; v.a.q--; } }
      lugar(v.de, v.desde, _a); lugar(v.a, v.hasta, _b);
      const alto = Math.max(0.9, _a.distanceTo(_b) * 0.16) * (v.compartido ? 0.4 : 1);
      const camino = (x, out) => { out.lerpVectors(_a, _b, x); out.y += Math.sin(Math.PI * x) * alto; out.z += Math.sin(Math.PI * x) * 0.9; return out; };
      camino(a, v.m.position);
      const duenno = a <= 0 ? v.de : a >= 1 ? v.a : null;
      v.m.visible = duenno ? duenno.g.visible : true;
      v.m.material = a >= 1 ? v.matFin : v.matIni;
      v.m.scale.setScalar(a <= 0 ? 0.14 * v.de.g.scale.x : a >= 1 ? 0.15 * v.a.g.scale.x : 0.18);
      const enCurso = !vista && paso === 1 && u > 0.02 && u < 0.98;
      v.puntos.visible = v.etq.visible = enCurso;
      if (enCurso) {
        v.puntos.children.forEach((p, i) => camino(i / (v.puntos.children.length - 1), p.position));
        v.etq.position.copy(v.m.position); v.etq.position.y += 0.8;
      }
      v.estela.forEach((o, i) => { const x = a - 0.06 * (i + 1); o.visible = !vista && a > 0 && a < 1 && x > 0; if (o.visible) camino(x, o.position); });
    });
    A.comparte = compartidos ? `comparte ${compartidos} ${compartidos > 1 ? 'pares' : 'par'}` : '';
    [A, ...an.comps].forEach(ponerEtiqueta);

    // la capa que quedó vacía se apaga y la anterior pasa a ser la última
    const apaga = paso < 2 ? 0 : paso === 2 ? suave(k / 0.45) : 1;
    const vacian = st.modo === 'pierde' ? [A] : st.modo === 'gana' ? an.comps : [];
    vacian.forEach(x => {
      const val = x.capaVal, prev = x.capas[val.n - 2];
      val.anillo.material.opacity = 0.95 * (1 - apaga); val.anillo.visible = apaga < 1;
      if (!prev) return;
      prev.anillo.material.color.set(C_ANILLO_INT).lerp(_color.set(C_ANILLO), apaga);
      prev.el.forEach(q => { q.m.material = matColor(apaga >= 0.5 ? C_PROPIO : C_INT); });
    });

    // resplandores: la última capa al partir y al quedar lista; al final, las capas iguales de los dos a la vez
    const late = 0.5 + 0.3 * Math.sin(st.t * 5);
    [A, N, ...an.comps].forEach(x => x.capas.forEach(c => { c.halo.material.opacity = 0; }));
    if (paso === 0) A.capaVal.halo.material.opacity = late;
    else if (paso === 2) {
      const ultima = st.modo === 'pierde' ? A.capas[A.capaVal.n - 2] : A.capaVal;
      if (ultima) ultima.halo.material.opacity = late * suave(k / 0.3);
    } else if (paso === 3 && !e.fin) {
      const llenas = st.modo === 'pierde' ? A.capas.slice(0, -1) : A.capas;
      [...llenas, ...N.capas].forEach(c => { c.halo.material.opacity = late; });
    }

    visto.visible = paso === 3;
    visto.position.set(st.modo === 'comparte' ? N.g.position.x : 0, an.yVisto, 0.3);
  }

  elegir('Na');
  app.ganchos.elegir = (s, modo) => elegir(s, modo);
  app.extra.octeto = {
    elemento: () => st.s, modo: () => st.modo, ejemplo: () => st.ej, elegir: (s, modo, ej) => elegir(s, modo, ej),
    fichas: () => st.fichas.size, caja: () => { const f = st.fichas.get('H'); return f ? f.m.children.map((c) => c.geometry.type) : []; },
    electrones: () => (st.an ? st.an.trans.length : 0), socios: () => (st.an ? st.an.hs.length : 0),
  };

  return {
    actualizar(dt) {
      st.t += dt;
      const e = rep.actualizar(dt);
      const todos = [st.A, st.N, ...(st.an ? st.an.comps : [])];
      todos.forEach(A => { if (!A) return; A.capas.forEach((c, k) => c.el.forEach(x => { x.f += dt * 0.7 / (k + 1); x.m.position.set(Math.cos(x.f) * c.r, Math.sin(x.f) * c.r, 0); })); });
      dibujar(e);
      if (st.an) contar(e);
    },
    salir() {
      limpiarFrente();
      st.fichas.forEach(f => { f.mats[1].dispose(); f.borde.material.dispose(); }); // la caja y su material los libera P
      P.dispose();
      geoTotal.forEach(g => g.dispose());
    },
    caja() { return st.cajas[st.vista || 'vista'].clone(); },
  };
}
