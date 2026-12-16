// Tema 4 · Estabilidad: octeto y dueto
// De fondo, la tabla periódica (períodos 1 a 4) con los electrones de valencia de cada elemento dibujados como puntos.
// Al elegir un elemento se ilumina solo el camino hasta el gas noble al que se parece; el resto se apaga.
// Adelante, el átomo (modelo de capas) pierde, gana o comparte electrones hasta quedar como ese gas noble.
import * as THREE from 'three';
import { h, seccion, segmentado, boton, cargaTexto, sub } from '../ui.js';
import { EL, porZ, esMetal, esNoble, electronesValencia, configuracion, porNivel, formulaTexto } from '../quimica.js';
import { GEO, matColor, spriteTexto, cambiarTexto, flecha, ponerFlecha } from '../graficos.js';
import { letrero, vista, texto } from './comun.js';
import { paletaElementos } from '../panel_lab.js';
import { conEspalda } from './escenas/util.js';

const FILAS = 4;
const TILE = 2.0, PASO = 2.2;
const C_INT = '#8A97B0', C_PROPIO = '#1E5AA8', C_GANA = '#E0A200', C_COMP = '#18B4D8';
const CLASE_FONDO = { metal: '#E8ECF5', metaloide: '#FFF0DC', nometal: '#E4F5EA', noble: '#F0E6F8' };
const CLASE_BORDE = { metal: '#9AA9C4', metaloide: '#E0A040', nometal: '#6CC08C', noble: '#B38AD0' };
const NOBLES = [2, 10, 18, 36];
const NO_DISP = ['Ga']; // su ion (Ga³⁺) no queda igual a un gas noble: se deja fuera para no confundir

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
function texFicha(s) {
  if (cacheTex.has(s)) return cacheTex.get(s);
  const e = EL[s], ve = electronesValencia(s) ?? 0;
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const g = cv.getContext('2d');
  g.fillStyle = CLASE_FONDO[e.clase] || '#FFFFFF';
  g.beginPath(); g.roundRect ? g.roundRect(6, 6, W - 12, W - 12, 26) : g.rect(6, 6, W - 12, W - 12); g.fill();
  g.lineWidth = 6; g.strokeStyle = CLASE_BORDE[e.clase] || '#C9D1DE'; g.stroke();
  g.fillStyle = '#5B667A'; g.font = '800 30px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(String(e.z), 22, 18);
  g.textAlign = 'right'; g.fillText(`${ve} e⁻`, W - 22, 18);
  g.fillStyle = '#17202E'; g.font = '900 84px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(s, W / 2, 112);
  // electrones de valencia como en la notación de Lewis: primero uno por lado y luego en pares
  const tw = g.measureText(s).width;
  const rx = tw / 2 + 24, ry = 60;
  const lados = [[0, -ry], [rx, 0], [0, ry], [-rx, 0]];
  const n = s === 'He' ? 2 : ve;
  g.fillStyle = '#1E5AA8';
  for (let i = 0; i < n; i++) {
    const L = s === 'He' ? 1 : i % 4, par = s === 'He' ? (i === 0 ? -1 : 1) : (i < 4 ? (n > 4 + L ? -1 : 0) : 1);
    const [x, y] = lados[L];
    const dx = L % 2 === 0 ? par * 13 : 0, dy = L % 2 === 1 ? par * 13 : 0;
    g.beginPath(); g.arc(W / 2 + x + dx, 112 + y + dy, 8, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#3A4558'; g.font = '800 25px Nunito, system-ui, sans-serif';
  g.fillText(e.n, W / 2, 196);
  g.fillStyle = '#7A8499'; g.font = '800 22px Nunito, system-ui, sans-serif';
  g.fillText(`${e.z} p⁺ · ${neutrones(s)} n⁰ · ${e.z} e⁻`, W / 2, 228);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  cacheTex.set(s, t);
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
function crearAtomo(g, s, centro) {
  const A = { s, g: new THREE.Group(), q: 0, capas: [], val: [], ocupado: new Array(8).fill(null), extras: [] };
  A.g.position.copy(centro); g.add(A.g);
  const z = EL[s].z;
  const nuc = new THREE.Mesh(GEO.esfera, matColor('#E5484D', { emissive: new THREE.Color('#7A1015'), emissiveIntensity: 0.15 }));
  nuc.scale.setScalar(0.42); A.g.add(nuc);
  const tn = spriteTexto(`${z}+`, 0.36, { color: '#FFFFFF', contorno: 'rgba(120,16,20,0.9)', tam: 56, peso: 900, depthTest: false, orden: 18 });
  A.g.add(tn);
  const niv = porNivel(configuracion(z));
  A.nCapas = niv.length;
  niv.forEach((cant, k) => {
    const n = k + 1, r = radioCapa(n), valencia = n === niv.length;
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(r, valencia ? 0.05 : 0.03, 8, 120), new THREE.MeshBasicMaterial({ color: valencia ? '#E0A200' : '#AEB9CE', transparent: true, opacity: valencia ? 0.95 : 0.8 }));
    anillo.userData.propio = true; A.g.add(anillo);
    const capa = { n, r, anillo, el: [] };
    A.capas.push(capa);
    if (valencia && !esNoble(s)) {
      A.capaVal = capa;
      for (let i = 0; i < cant; i++) ponerEnSlot(A, i, C_PROPIO, 'propio');
    } else {
      const mat = matColor(valencia ? C_PROPIO : C_INT);
      for (let i = 0; i < cant; i++) { const m = new THREE.Mesh(GEO.esferaB, mat); m.scale.setScalar(0.13); A.g.add(m); capa.el.push({ m, f: (i / cant) * Math.PI * 2 + k * 0.5 }); }
      if (valencia) A.capaVal = capa;
    }
  });
  A.etq = letrero('', 0.56); A.g.add(A.etq);
  A.etq.position.set(0, radioCapa(A.nCapas) + 0.75, 0);
  ponerEtiqueta(A);
  return A;
}
function ponerEnSlot(A, k, color, tipo) {
  const duo = A.capaVal.n === 1;
  const r = A.capaVal.r, a = angSlot(k, duo);
  const m = new THREE.Mesh(GEO.esferaB, matColor(color, tipo === 'propio' ? {} : { emissive: new THREE.Color(color), emissiveIntensity: 0.35 }));
  m.scale.setScalar(tipo === 'propio' ? 0.14 : 0.15);
  m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
  A.g.add(m);
  A.ocupado[k] = { m, tipo };
  return m;
}
function ponerEtiqueta(A) {
  const s = A.s, z = EL[s].z, e = z - A.q;
  const nom = A.q ? `${s}${cargaTexto(A.q)}` : s;
  const extra = A.comparte ? ` · ${A.comparte}` : '';
  cambiarTexto(A.etq, `${nom} · ${z} p⁺ · ${neutrones(s)} n⁰ · ${e} e⁻${extra}`, { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });
}
function electronesPorCapa(A) {
  const out = A.capas.map(c => c.el.length);
  if (A.capaVal && !esNoble(A.s)) out[A.capaVal.n - 1] = A.ocupado.filter(Boolean).length;
  while (out.length && out[out.length - 1] === 0) out.pop();
  return out;
}

/* ---------- modo ---------- */
export function octeto(app, grupo) {
  const st = { s: 'Na', modo: 'pierde', vuelos: [], tw: [], t: 0, ocupado: false, fichas: new Map(), flechas: [] };
  const raiz = new THREE.Group(); grupo.add(raiz);
  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // la tabla del fondo se lee de frente: el giro tiene tope
  // tabla de fondo
  const tabla = new THREE.Group(); tabla.position.set(0, 4.3, -2.2); raiz.add(tabla);
  const geoF = new THREE.PlaneGeometry(TILE, TILE);
  const geoBorde = new THREE.PlaneGeometry(TILE + 0.22, TILE + 0.22);
  for (let z = 1; z <= 36; z++) {
    const e = porZ(z);
    if (e.p > FILAS || (e.g >= 3 && e.g <= 12)) continue;
    const m = conEspalda(new THREE.Mesh(geoF, new THREE.MeshBasicMaterial({ map: texFicha(e.s), transparent: true, toneMapped: false })));
    m.position.copy(posFicha(e.s));
    const borde = new THREE.Mesh(geoBorde, new THREE.MeshBasicMaterial({ color: '#E0A200', transparent: true, opacity: 0 }));
    borde.position.copy(m.position).add(new THREE.Vector3(0, 0, -0.02));
    tabla.add(borde, m);
    st.fichas.set(e.s, { m, borde, base: m.position.clone() });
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
  const frente = new THREE.Group(); frente.position.set(0, -4.4, 1.5); raiz.add(frente);
  const flechaCentro = spriteTexto('→', 1.3, { color: '#7A8499', tam: 80, peso: 900, contorno: '#FFFFFF' });
  const flechaTxt = spriteTexto('se parece a', 0.42, { color: '#5B667A', tam: 44, peso: 800, contorno: '#FFFFFF' }); flechaTxt.position.y = 0.95;
  frente.add(flechaCentro, flechaTxt);
  const visto = spriteTexto('', 0.52, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.97)', borde: '#8FD0A8', tam: 44, peso: 900, padding: 16, depthTest: false, orden: 21 });
  visto.visible = false; frente.add(visto);

  // panel
  const pasos = h('div', { class: 'oct-pasos' });
  const cuenta = h('div', { class: 'oct-cuenta' });
  const modos = h('div');
  const btnVer = boton('▶ Ver cómo lo logra', () => animar(), 'primario');
  const btnVolver = boton('Volver al átomo neutro', () => elegir(st.s, st.modo));
  const paleta = paletaElementos((s) => elegir(s), { filas: FILAS, transicion: false, desactivar: NO_DISP, sel: st.s });
  app.panel.append(
    texto('Los <b>gases nobles</b> (grupo 8A) casi no reaccionan: su última capa está llena, con <b>8 electrones</b> (octeto) o <b>2</b> en el helio (dueto). Los demás átomos <b>pierden, ganan o comparten</b> electrones de valencia hasta quedar con la misma cantidad de electrones que el gas noble más cercano.'),
    seccion('Elija un elemento', paleta, texto('Atrás, en la tabla, cada punto azul es un electrón de valencia. Fíjese: el número del grupo A es la cantidad de puntos.', 'suave')),
    seccion('¿Qué le pasa?', pasos, modos, h('div', { class: 'acciones' }, btnVer, btnVolver)),
    seccion('Antes y después', cuenta),
    h('p', { class: 'ptxt suave', html: `<span style="color:${C_PROPIO}">●</span> electrón propio · <span style="color:${C_GANA}">●</span> ganado · <span style="color:${C_COMP}">●</span> compartido · anillo amarillo: capa de valencia` }),
  );

  function limpiarFrente() {
    [st.A, st.N].forEach(A => { if (A) { frente.remove(A.g); A.g.traverse(o => { if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } if (o.isSprite) o.material.dispose(); }); } });
    st.vuelos.forEach(v => frente.remove(v.m)); st.vuelos = []; st.tw = [];
    st.flechas.forEach(f => tabla.remove(f)); st.flechas = [];
    st.A = st.N = null;
  }

  function elegir(s, modo) {
    const plan = planOcteto(s);
    st.s = s; st.plan = plan;
    st.modo = modo && plan.modos.includes(modo) ? modo : plan.modos[0] || null;
    st.ocupado = false;
    limpiarFrente();
    // camino en la tabla: del elemento al gas noble, contando de a un electrón
    const z0 = EL[s].z, z1 = EL[plan.noble].z, paso = z1 >= z0 ? 1 : -1;
    const camino = []; for (let z = z0; z !== z1 + paso; z += paso) camino.push(porZ(z).s);
    st.fichas.forEach((f, k) => {
      const en = camino.includes(k);
      f.m.material.opacity = en ? 1 : 0.22;
      f.m.position.z = f.base.z + (en ? 0.5 : 0);
      f.m.scale.setScalar(en ? 1.06 : 1);
      f.borde.position.z = f.m.position.z - 0.02; f.borde.scale.setScalar(en ? 1.06 : 1);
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
      et.position.copy(a.clone().lerp(b, 0.5)).setZ(1.1).add(new THREE.Vector3(0, 0.5, 0));
      tabla.add(fl, et); st.flechas.push(fl, et);
    }
    // átomo y gas noble
    const rA = radioCapa(porNivel(configuracion(EL[s].z)).length), rN = radioCapa(porNivel(configuracion(EL[plan.noble].z)).length);
    const sep = Math.max(rA, rN) + 2.4;
    st.A = crearAtomo(frente, s, new THREE.Vector3(esNoble(s) ? 0 : -sep, 0, 0));
    if (!esNoble(s)) { st.N = crearAtomo(frente, plan.noble, new THREE.Vector3(sep, 0, 0)); }
    flechaCentro.visible = flechaTxt.visible = !esNoble(s);
    visto.visible = false;
    if (st.modo === 'comparte' && st.N) visto.position.set(st.N.g.position.x, -rN - 0.95, 0.3); else visto.position.set(0, -Math.max(rA, rN) - 0.75, 0.3);
    // con átomos que llegan a compartir, el letrero del átomo sube para no quedar tapado
    if (st.modo === 'comparte') st.A.etq.position.y = rA + 2.3;
    paleta.poner([s]);
    pintarPanel();
    btnVer.disabled = esNoble(s); btnVolver.disabled = true;
    if (!st.encuadrado) { st.encuadrado = true; vista(app, new THREE.Vector3(0, 0.7, 0), 26.5, new THREE.Vector3(0, 0.06, 1)); }
  }

  function pintarPanel(fin = false) {
    const s = st.s, E = EL[s], plan = st.plan, N = EL[plan.noble];
    const nobleTxt = `el ${N.n.toLowerCase()} (${plan.noble})`;
    const total = E.z, objetivo = N.z;
    let html = `<ol class="oct-lista"><li><b>${E.n}</b> tiene <b>${plan.ve} ${plan.ve === 1 ? 'electrón' : 'electrones'} de valencia</b> (los puntos de su ficha) y ${total} electrones en total.</li>`;
    if (esNoble(s)) html += `<li>Es un gas noble: su última capa ya está llena (${s === 'He' ? '2 electrones: dueto' : '8 electrones: octeto'}). <b>No necesita ganar, perder ni compartir.</b> Por eso casi no reacciona.</li>`;
    else if (st.modo === 'pierde') html += `<li>El gas noble más cercano es ${nobleTxt}, con ${objetivo} electrones. Le cuesta menos <b>perder ${plan.k}</b> que ganar ${8 - plan.ve}.</li><li>Al perder ${plan.k} ${plan.k > 1 ? 'electrones' : 'electrón'} queda como el ion <b>${s}${cargaTexto(plan.k)}</b>: ${objetivo} electrones, igual que ${nobleTxt}. Sigue teniendo ${total} protones: sigue siendo ${E.n.toLowerCase()}.</li>`;
    else if (st.modo === 'gana') html += `<li>El gas noble más cercano es ${nobleTxt}, con ${objetivo} electrones. Le faltan <b>${plan.k}</b>: le conviene <b>ganarlos</b> (por ejemplo, de un metal).</li><li>Queda como el ion <b>${s}${cargaTexto(-plan.k)}</b>, con ${objetivo} electrones como ${nobleTxt}.</li>`;
    else if (plan.excepcion) html += `<li>El boro tiene solo 3 electrones de valencia: los <b>comparte</b> con 3 átomos (como en el BH₃ o el BF₃).</li><li>Queda con <b>6 electrones</b> a su alrededor, no 8: es una <b>excepción</b> a la regla del octeto.</li>`;
    else html += `<li>El gas noble más cercano es ${nobleTxt}. Le faltan <b>${plan.k}</b> electrones: los consigue <b>compartiendo</b> ${plan.k} ${plan.k > 1 ? 'pares' : 'par'} con otros átomos (aquí, con ${plan.k} hidrógeno${plan.k > 1 ? 's' : ''}).</li><li>Así cuenta ${s === 'H' ? '2 electrones a su alrededor (dueto), como el helio' : `8 electrones a su alrededor (octeto), como ${nobleTxt}`}. No queda con carga: forma enlaces covalentes.</li>`;
    html += '</ol>';
    pasos.innerHTML = html;
    modos.innerHTML = '';
    if (plan.modos.length > 1) {
      const nombres = { pierde: 'Pierde', gana: 'Gana (ion)', comparte: 'Comparte (molécula)' };
      modos.append(segmentado(plan.modos.map(m => [m, nombres[m]]), st.modo, (v) => elegir(st.s, v)));
    }
    // cuenta de partículas: antes, después y el gas noble
    const despues = st.modo === 'pierde' ? total - plan.k : st.modo === 'gana' ? total + plan.k : total;
    const carga = st.modo === 'pierde' ? plan.k : st.modo === 'gana' ? -plan.k : 0;
    const capas = (ne) => porNivel(configuracion(ne)).join(', ');
    const filaN = esNoble(s) ? '' : `<tr><td>${N.n}</td><td>${N.z}</td><td>${N.z}</td><td>${capas(N.z)}</td></tr>`;
    const filaD = esNoble(s) ? '' : st.modo === 'comparte'
      ? `<tr class="${fin ? 'ok' : ''}"><td>${E.n} en ${s === 'H' ? 'H₂' : sub(formulaTexto({ [s]: 1, H: plan.k }))}</td><td>${total}</td><td>${total} + ${plan.k} compart.</td><td>${plan.excepcion ? '6 en la última' : s === 'H' ? '2 (dueto)' : '8 en la última'}</td></tr>`
      : `<tr class="${fin ? 'ok' : ''}"><td>Ion ${s}${cargaTexto(carga)}</td><td>${total}</td><td>${despues}</td><td>${capas(despues)}</td></tr>`;
    cuenta.innerHTML = `<table class="tablita"><thead><tr><th></th><th>p⁺</th><th>e⁻</th><th>e⁻ por capa</th></tr></thead><tbody><tr><td>${E.n} (neutro)</td><td>${total}</td><td>${total}</td><td>${capas(total)}</td></tr>${filaD}${filaN}</tbody></table>`;
  }

  // electrón que viaja (sale, llega o se comparte)
  function volar(desde, hasta, color, dur, fin, fundir) {
    const mat = fundir === 'sale' ? new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.4, transparent: true }) : matColor(color, { emissive: new THREE.Color(color), emissiveIntensity: 0.4 });
    const m = new THREE.Mesh(GEO.esferaB, mat);
    m.scale.setScalar(0.17); m.position.copy(desde); frente.add(m);
    const etq = spriteTexto('e⁻', 0.3, { color: '#5B4300', contorno: '#FFFFFF', tam: 46, peso: 900, depthTest: false, orden: 22 });
    etq.position.set(0, 2.1, 0); etq.scale.multiplyScalar(1 / 0.17); m.add(etq);
    st.vuelos.push({ m, desde: desde.clone(), hasta: hasta.clone(), t: 0, dur, fin, fundir, alto: Math.max(0.5, desde.distanceTo(hasta) * 0.25) });
  }
  function animar() {
    if (st.ocupado || esNoble(st.s)) return;
    elegir(st.s, st.modo);
    st.ocupado = true; btnVer.disabled = true;
    const A = st.A, plan = st.plan, base = A.g.position;
    const llenos = () => A.ocupado.map((o, k) => (o ? k : -1)).filter(k => k >= 0);
    const terminar = () => {
      st.ocupado = false; btnVolver.disabled = false; btnVer.disabled = false;
      ponerEtiqueta(A);
      const pc = electronesPorCapa(A);
      visto.visible = true;
      const txt = st.modo === 'comparte'
        ? (plan.excepcion ? `Queda con 6 e⁻ alrededor: excepción` : `Cuenta ${st.s === 'H' ? 2 : 8} e⁻ en su última capa, como el ${EL[plan.noble].n.toLowerCase()} ✓`)
        : `Igual que el ${EL[plan.noble].n.toLowerCase()}: ${pc.join(' · ')} ✓`;
      cambiarTexto(visto, txt, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.97)', borde: '#8FD0A8', tam: 44, peso: 900, padding: 16 });
      pintarPanel(true);
    };
    if (st.modo === 'pierde') {
      const salir = () => {
        const L = llenos();
        if (!L.length) {
          // la capa de valencia quedó vacía: desaparece y la capa anterior pasa a ser la última
          st.tw.push({ t: 0, dur: 0.6, f: (k) => { A.capaVal.anillo.material.opacity = 0.95 * (1 - k); }, fin: () => { A.capaVal.anillo.visible = false; const prev = A.capas[A.capaVal.n - 2]; if (prev) { prev.anillo.material.color.set('#E0A200'); prev.el.forEach(x => x.m.material = matColor(C_PROPIO)); } terminar(); } });
          return;
        }
        const k = L[L.length - 1], o = A.ocupado[k];
        const p = o.m.position.clone().add(base);
        A.g.remove(o.m); A.ocupado[k] = null;
        A.q += 1; ponerEtiqueta(A);
        const dir = p.clone().sub(base).normalize();
        volar(p, p.clone().addScaledVector(dir, 3.2).add(new THREE.Vector3(0, 1.2, 0)), C_PROPIO, 0.75, salir, 'sale');
      };
      salir();
    } else if (st.modo === 'gana') {
      let n = 0;
      const llegar = () => {
        if (n >= plan.k) { terminar(); return; }
        const k = A.ocupado.findIndex((o, i) => !o && i < (A.capaVal.n === 1 ? 2 : 8));
        const a = angSlot(k, A.capaVal.n === 1), r = A.capaVal.r;
        const destino = base.clone().add(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
        const origen = base.clone().add(new THREE.Vector3(-r - 3.5, 2.6 + n * 0.5, 0.5));
        n++;
        volar(origen, destino, C_GANA, 0.85, () => { ponerEnSlot(A, k, C_GANA, 'gana'); A.q -= 1; ponerEtiqueta(A); llegar(); }, 'entra');
      };
      llegar();
    } else {
      // comparte: llegan átomos de hidrógeno y cada uno aporta un electrón que queda en pareja
      const duo = A.capaVal.n === 1;
      const lados = [];
      if (duo) lados.push(1);
      else for (let L = 0; L < 4 && lados.length < plan.k; L++) { const a1 = A.ocupado[L], b1 = A.ocupado[L + 4]; if (a1 && !b1) lados.push(L); }
      const r = A.capaVal.r;
      let hechos = 0;
      lados.forEach((L, i) => {
        const ang = duo ? 0 : THREE.MathUtils.degToRad(LADOS[L]);
        const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
        const H = new THREE.Group();
        const esf = new THREE.Mesh(GEO.esfera, matColor('#F2F2F2')); esf.scale.setScalar(0.42); H.add(esf);
        const tH = spriteTexto('H', 0.4, { color: '#17202E', contorno: '#FFFFFF', tam: 56, peso: 900, depthTest: false, orden: 19 }); H.add(tH);
        const anH = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.025, 6, 60), new THREE.MeshBasicMaterial({ color: '#AEB9CE' })); anH.userData.propio = true; H.add(anH);
        const lejos = dir.clone().multiplyScalar(r + 4.5), cerca = dir.clone().multiplyScalar(r + 0.95);
        H.position.copy(lejos); A.g.add(H);
        st.tw.push({ t: -i * 0.35, dur: 1.0, f: (k) => { const s2 = k * k * (3 - 2 * k); H.position.lerpVectors(lejos, cerca, s2); }, fin: () => {
          const desde = A.g.position.clone().add(cerca).addScaledVector(dir, -0.75);
          const kslot = duo ? 1 : L + 4;
          const a = angSlot(kslot, duo);
          const hasta = A.g.position.clone().add(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
          volar(desde, hasta, C_COMP, 0.55, () => { ponerEnSlot(A, kslot, C_COMP, 'comp'); hechos++; if (hechos === lados.length) { A.comparte = `comparte ${lados.length} ${lados.length > 1 ? 'pares' : 'par'}`; terminar(); } });
        } });
      });
    }
  }

  elegir('Na');

  return {
    actualizar(dt) {
      st.t += dt;
      [st.A, st.N].forEach(A => { if (!A) return; A.capas.forEach((c, k) => c.el.forEach(x => { x.f += dt * 0.7 / (k + 1); x.m.position.set(Math.cos(x.f) * c.r, Math.sin(x.f) * c.r, 0); })); });
      const fines = [];
      st.tw = st.tw.filter(w => { w.t += dt; if (w.t < 0) return true; const k = Math.min(1, w.t / w.dur); w.f(k); if (k >= 1) { if (w.fin) fines.push(w.fin); return false; } return true; });
      st.vuelos = st.vuelos.filter(v => {
        v.t += dt;
        const k = Math.min(1, v.t / v.dur), s2 = k * k * (3 - 2 * k);
        v.m.position.lerpVectors(v.desde, v.hasta, s2); v.m.position.y += Math.sin(Math.PI * s2) * v.alto;
        if (v.fundir === 'sale') v.m.material.opacity = 1 - k * k;
        if (k >= 1) { frente.remove(v.m); if (v.fundir === 'sale') v.m.material.dispose(); v.m.children.forEach(c => c.material.dispose()); if (v.fin) fines.push(v.fin); return false; }
        return true;
      });
      fines.forEach(f => f());
    },
    salir() {
      limpiarFrente();
      st.fichas.forEach(f => { f.m.material.dispose(); f.borde.material.dispose(); });
      geoTotal.forEach(g => g.dispose());
    },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
}
