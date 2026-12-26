// Tema 4 · Estabilidad: octeto y dueto
// La tabla periódica (períodos 1 a 4) ocupa la escena: se toca un elemento y se encienden él y su gas noble, con la lectura directa
// de cuántos electrones de valencia tiene y qué hace con ellos (escenas/octeto_tabla.js; las reglas, en octeto_calc.js).
// Al animar, la tabla deja su lugar al átomo (modelo de capas), que pierde, gana o comparte electrones hasta quedar como el gas noble.
// La animación va por pasos y con un compañero para cada electrón (cloro, sodio o hidrógeno): todo se dibuja según
// el instante que pide el reproductor, así se puede pausar, retroceder y cambiar la velocidad.
import * as THREE from 'three';
import { h, seccion, segmentado, cargaTexto, junto, sub, reproductor, carrusel, controlesPantalla, aviso, IC } from '../ui.js';
import { EL, esNoble, configuracion, porNivel, formulaTexto } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, cambiarTexto, lineaPuntos } from '../graficos.js';
import { TINTA } from './paleta_tabla.js';
import { EJ_CARBONO } from '../enlace_ejemplos.js';
import { FICHAS, NO_DISP, planOcteto, lecturaOcteto } from '../octeto_calc.js';
import { letrero, texto } from './comun.js';
import { esAlta } from './escenas/taller.js';
import { crearTablaOcteto, formaDe } from './escenas/octeto_tabla.js';
import { suave } from './escenas/util.js';
import { sonido } from '../sonido.js';

const C_INT = '#8A97B0', C_PROPIO = '#1E5AA8', C_GANA = '#E0A200', C_COMP = '#18B4D8';
const C_ANILLO = '#E0A200', C_ANILLO_INT = '#AEB9CE';

// energías de ionización en kJ/mol (CRC Handbook of Chemistry and Physics):
// [cuántos electrones pierde, la del último que pierde, la del siguiente]
const IONIZA = { Li: [1, 520, 7298], Na: [1, 496, 4562], K: [1, 419, 3052], Mg: [2, 1451, 7733], Ca: [2, 1145, 4912], Al: [3, 2745, 11577] };
const ORDINAL = ['', '1.er', '2.º', '3.er', '4.º'];
const miles = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ' ');
const DUR_ELECTRON = 3; // segundos que dura el viaje de cada electrón
const FY = -4.4, FZ = 1.5; // dónde va el grupo de átomos
const neutrones = (s) => Math.max(0, Math.round(EL[s].m) - EL[s].z);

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
function crearAtomo(g, s, centro, { escala = 1, rol = 'elegido', corto = false, breve = corto } = {}) {
  const A = { s, g: new THREE.Group(), q: 0, escala, breve, comparte: '', capas: [], ocupado: new Array(8).fill(null) };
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
  const t = A.breve ? `${nom} · ${e} e⁻${extra}` : `${nom} · ${z} p⁺ · ${neutrones(s)} n⁰ · ${e} e⁻${extra}`;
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
  const st = { s: 'Na', modo: 'pierde', ej: 'ch4', t: 0, an: null, clave: '', vista: '', cajas: {}, entra: 1 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const frenteCamara = new THREE.Vector3(0, 0.06, 1);
  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // la tabla se lee de frente: el giro tiene tope
  // la tabla se arma con la forma del espacio que queda libre, y de nuevo si ese espacio cambia de forma
  const formaAhora = () => { const c = app.libreCfg, a = c && c.ancho ? { w: c.ancho, h: c.alto } : (({ x0, x1, y0, y1 }) => ({ w: x1 - x0, h: y1 - y0 }))(app.areaLibre()); return formaDe(a.w, a.h, esAlta(app)); };
  let tabla = crearTablaOcteto(app, raiz, formaAhora());

  // átomos adelante
  const frente = new THREE.Group(); frente.position.set(0, FY, FZ); raiz.add(frente);
  const visto = spriteTexto('', 0.52, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.97)', borde: '#8FD0A8', tam: 44, peso: 900, padding: 16, depthTest: false, orden: 21 });
  visto.visible = false; visto.userData.prio = 2; frente.add(visto);

  // panel
  const lectura = h('p', { class: 'ptxt oct-lectura', 'aria-live': 'polite' });
  const cuenta = h('div', { class: 'oct-cuenta' });
  const modos = h('div');
  const relato = h('div', { class: 'resultado corrido', hidden: true, 'aria-live': 'polite' });
  const porque = h('div', { class: 'resultado t-apolar oct-porque', hidden: true });
  const quePasa = seccion('¿Qué le pasa?', modos, relato, porque);
  quePasa.classList.add('oct-que'); // sin nada que contar todavía, el título no se muestra
  const rep = reproductor({ pasos: [{ t: 'Cómo parte', dur: 3 }], accion: { texto: 'Animar', icono: IC.play } });
  // el elemento también se elige desde la barra (con el teclado, las teclas , y .)
  const car = carrusel(app, { items: FICHAS.filter((s) => !NO_DISP.includes(s)).map((s) => ({ id: s, t: `${EL[s].n} (${s})`, corto: s })), valor: st.s, etiqueta: 'Elementos', unidad: 'elementos', compacta: true, alCambiar: (s) => elegir(s) });
  const aTabla = h('button', { class: 'btn', hidden: true, title: 'Volver a la tabla para elegir otro elemento', onclick: () => rep.reiniciar() }, 'Ver la tabla');
  controlesPantalla(app, car, rep, aTabla);
  app.panel.append(
    texto('Los <b>gases nobles</b> (grupo 8A) casi no reaccionan: su última capa está llena, con <b>8 electrones</b> (octeto) o <b>2</b> en el helio (dueto). Los demás tienden a <b>ceder, ganar o compartir</b> electrones de valencia hasta quedar como su gas noble más cercano.'),
    texto('En la tabla de la escena, al elegir un elemento quedan encendidos solo él y su gas noble, para compararlos.', 'suave'),
    lectura,
    quePasa,
    seccion('Antes y después', cuenta),
    texto(`<span style="color:${C_PROPIO}">●</span> electrón propio · <span style="color:${C_GANA}">●</span> ganado · <span style="color:${C_COMP}">●</span> compartido · anillo amarillo: capa de valencia`, 'suave clave'),
  );

  function limpiarFrente() {
    const an = st.an;
    if (an) {
      an.trans.forEach(v => { v.m.removeFromParent(); v.etq.removeFromParent(); v.etq.material.dispose(); v.puntos.removeFromParent(); v.estela.forEach(x => x.removeFromParent()); });
      an.comps.forEach(liberarAtomo);
      an.hs.forEach(H => { H.g.traverse(o => { if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } if (o.isSprite) o.material.dispose(); }); H.g.removeFromParent(); });
    }
    [st.A, st.N].forEach(A => { if (A) liberarAtomo(A); });
    st.A = st.N = st.an = null;
  }

  const ejC = () => EJ_CARBONO.find((e) => e.id === st.ej) || EJ_CARBONO[0];
  const conEjemplos = () => st.s === 'C' && st.modo === 'comparte'; // el carbono comparte con distintos socios
  function elegir(s, modo, ej) {
    const plan = planOcteto(s);
    if (s !== st.s) { st.ej = 'ch4'; sonido.tocar('nota', { x: ((EL[s].x - 1) / 17) * 0.75 + ((7 - Math.min(7, EL[s].y)) / 6) * 0.25 }); } // sube hacia la derecha y hacia arriba de la tabla
    if (ej) st.ej = ej;
    st.s = s; st.plan = plan;
    st.modo = modo && plan.modos.includes(modo) ? modo : plan.modos[0] || null;
    limpiarFrente();
    tabla.poner(s);
    // átomo y gas noble
    const rA = radioCapa(porNivel(configuracion(EL[s].z)).length), rN = radioCapa(porNivel(configuracion(EL[plan.noble].z)).length);
    const sep = Math.max(rA, rN) + 2.4;
    st.alta = esAlta(app); // en un celular vertical los letreros van breves y el gas noble llega recién al final: todo se ve más grande
    st.A = crearAtomo(frente, s, new THREE.Vector3(esNoble(s) ? 0 : -sep, 0, 0), { breve: st.alta });
    if (!esNoble(s)) st.N = crearAtomo(frente, plan.noble, new THREE.Vector3(sep, 0, 0), { rol: 'noble', breve: st.alta });
    if (st.modo === 'comparte') st.A.etq.position.y = rA + 3.6; // los átomos que llegan a compartir no tapan su letrero
    armarEscena(rA, rN, sep);
    car.poner(s);
    pintarModos();
    pintarPanel();
    st.clave = ''; if (st.vista !== 'vista') st.vista = ''; // en la tabla, la vista no se mueve al elegir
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
    st.cajas = { vista: tabla.caja() };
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
        nuevoViaje(an, { m: A.ocupado[k], de: A, desde: localSlot(A, k), a: C, hasta: localSlot(C, libre), color: C_GANA, dice: 'e⁻' });
      });
    } else if (st.modo === 'gana') {
      const libres = [...Array(A.capaVal.n === 1 ? 2 : 8).keys()].filter(i => !A.ocupado[i]);
      an.comps.forEach((C, j) => {
        const k = C.ocupado.findIndex(o => o);
        nuevoViaje(an, { m: C.ocupado[k], de: C, desde: localSlot(C, k), a: A, hasta: localSlot(A, libres[j]), color: C_GANA, dice: 'e⁻' });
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
          nuevoViaje(an, { m, de: H, desde: dir.clone().multiplyScalar(-0.9), a: A, hasta: localSlot(A, slot), color: C_COMP, dice: 'e⁻', compartido: true });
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
    st.cajas.anim = caja(-an.X - Math.max(partida, st.alta ? 2 : 3.4), FY - bajo - 0.5, st.alta ? (n ? rC + 0.4 : partida - an.X) : an.X + Math.max(rN, 3.4), FY + alto, FZ - 0.5, FZ + 0.9);
    // y al final, el ion (o la molécula) junto al gas noble
    const rFin = share ? molecula : radioCapa(an.final.length);
    an.X4 = Math.max((rFin + rN) / 2 + 0.8, st.alta ? 2.9 : 4.4);
    an.yVisto = -Math.max(share ? molecula : rA, rN) - 0.75;
    const ladoTxt = st.alta ? 2.4 : 3.6; // lo que ocupa el letrero a cada lado
    st.cajas.junto = caja(-an.X4 - Math.max(rFin, ladoTxt), FY + an.yVisto - 0.5, an.X4 + Math.max(rN, ladoTxt), FY + Math.max(share ? rA + 4.1 : rA + 1.25, rN + 1.25), FZ - 0.5, FZ + 0.9);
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
    const L = lecturaOcteto(s), que = plan.k > 1 ? ['los', 'pares'] : ['lo', 'par'];
    const queda = esNoble(s) ? ''
      : st.modo === 'pierde' ? `Al ${plan.k > 1 ? `ceder ${plan.k}` : 'cederlo'} queda como el ion <b>${s}${cargaTexto(plan.k)}</b>: ${objetivo} electrones, igual que ${nobleTxt}. Conserva sus ${total} protones, así que sigue siendo ${E.n.toLowerCase()}. Ceder ${plan.k} requiere mucha menos energía que ganar ${8 - plan.ve}.`
        : st.modo === 'gana' ? `Si ${que[0]} <b>gana</b> (por ejemplo, de un metal), queda como el ion <b>${s}${cargaTexto(-plan.k)}</b>, con ${objetivo} electrones como ${nobleTxt}.`
          : plan.excepcion ? 'Los <b>comparte</b> con 3 átomos, como en el BH₃ o el BF₃.'
            : `Si ${que[0]} <b>comparte</b>, forma ${plan.k} ${que[1]} con otros átomos (aquí, ${s === 'C' ? `${ejC().nombre}, ${sub(ejC().f)}` : `con ${plan.k} ${plan.k > 1 ? 'hidrógenos' : 'hidrógeno'}`}) y cuenta ${s === 'H' ? '2 electrones' : '8 electrones'} a su alrededor. No queda con carga.`;
    lectura.innerHTML = junto(L.texto.replace(L.quien, `<b>${L.quien}</b>`).replace(L.hace, `<b>${L.hace}</b>`) + (queda ? ` ${queda}` : ''));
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
    const dice = junto(frase(paso)), why = paso === 3 ? porQue() : '';
    relato.innerHTML = `<b>Paso ${paso + 1} de 4 · ${TITULOS()[paso]}</b><p>${dice}</p>`;
    porque.innerHTML = why;
    app.anuncio.guia(dice, why);
  }

  function encuadrar(nombre) {
    if (st.vista === nombre) return;
    st.vista = nombre;
    app.encuadrarLibre(st.cajas[nombre], frenteCamara, nombre === 'vista' ? 1.03 : undefined);
  }
  // si el espacio libre cambió de forma (se giró el celular, se ensanchó «Leer»), la tabla se arma con la que le conviene
  function acomodar() {
    if (app.anchoEnMarcha || app.viajando) return;
    const f = formaAhora(); if (f[0] === tabla.forma && Math.abs(f[1] - tabla.R) < 0.15) return;
    const seVe = tabla.grupo.visible;
    tabla.salir(); tabla = crearTablaOcteto(app, raiz, f); tabla.poner(st.s); tabla.grupo.visible = seVe;
    st.cajas.vista = tabla.caja();
    if (st.vista === 'vista') st.vista = '';
  }

  /* ---------- la escena en el instante que pide el reproductor ---------- */
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _color = new THREE.Color();
  const lugar = (quien, local, out) => out.copy(quien.g.position).addScaledVector(local, quien.g.scale.x);
  function dibujar(e) {
    const an = st.an, A = st.A, N = st.N;
    const vista = !an || e.nuevo; // antes de empezar se ve la tabla; al animar, los átomos, y ahí se quedan
    encuadrar(vista ? 'vista' : e.paso < 3 ? 'anim' : 'junto');
    if (tabla.grupo.visible !== vista) st.entra = 0;
    tabla.grupo.visible = vista; frente.visible = !vista;
    if (aTabla.hidden !== vista) aTabla.hidden = vista;
    if (vista) return;
    const paso = e.paso, k = e.k, t = e.t;
    const X = paso < 3 ? THREE.MathUtils.lerp(an.sep, an.X, suave(t)) : THREE.MathUtils.lerp(an.X, an.X4, suave(k / 0.3));
    A.g.position.x = -X; N.g.position.x = X; N.g.visible = !st.alta || paso === 3;

    // los compañeros están solo mientras pasan los electrones
    const fuera = paso < 3 ? 0 : suave(k / 0.25);
    an.comps.forEach(C => { C.g.visible = fuera < 1; C.g.scale.setScalar(C.escala * Math.max(0.001, 1 - fuera)); });
    const avance = (j) => Math.min(1, Math.max(0, (t - 3 - DUR_ELECTRON * j) / DUR_ELECTRON)); // del viaje j, de 0 a 1
    an.hs.forEach((H, j) => {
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
      const enCurso = paso === 1 && u > 0.02 && u < 0.98;
      v.puntos.visible = v.etq.visible = enCurso;
      if (enCurso) {
        v.puntos.children.forEach((p, i) => camino(i / (v.puntos.children.length - 1), p.position));
        v.etq.position.copy(v.m.position); v.etq.position.y += 0.55;
      }
      v.estela.forEach((o, i) => { const x = a - 0.06 * (i + 1); o.visible = a > 0 && a < 1 && x > 0; if (o.visible) camino(x, o.position); });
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
    fichas: () => tabla.fichas, forma: () => tabla.forma, enTabla: () => tabla.grupo.visible, lectura: () => lecturaOcteto(st.s).texto,
    punto: (s) => tabla.punto(s), // dónde está una casilla en la escena, para probarla con un toque de verdad
    electrones: () => (st.an ? st.an.trans.length : 0), socios: () => (st.an ? st.an.hs.length : 0),
  };

  return {
    actualizar(dt) {
      st.t += dt;
      const e = rep.actualizar(dt);
      const todos = [st.A, st.N, ...(st.an ? st.an.comps : [])];
      todos.forEach(A => { if (!A) return; A.capas.forEach((c, k) => c.el.forEach(x => { x.f += dt * 0.7 / (k + 1); x.m.position.set(Math.cos(x.f) * c.r, Math.sin(x.f) * c.r, 0); })); });
      acomodar();
      dibujar(e);
      if (st.an) contar(e);
      tabla.actualizar(dt);
      if (st.entra < 1) { // la tabla y los átomos entran creciendo un poco, sin aparecer de golpe
        st.entra = Math.min(1, st.entra + dt * 3);
        const k = 0.9 + 0.1 * suave(st.entra);
        frente.scale.setScalar(k); frente.position.set(0, FY, FZ);
      }
    },
    alPasar(ray) { const s = tabla.grupo.visible ? tabla.enRayo(ray) : null; tabla.senalar(s && !NO_DISP.includes(s) ? s : null); return s ? 'pointer' : false; },
    alTocar(ray) {
      const s = tabla.grupo.visible ? tabla.enRayo(ray) : null; if (!s) return;
      if (NO_DISP.includes(s)) { aviso(`${EL[s].n}: su ion no queda igual a un gas noble, por eso aquí no se compara.`); return; }
      if (esNoble(s)) sonido.tocar('nota:campana', { x: 0.8 });
      if (s !== st.s) elegir(s);
      return true;
    },
    salir() { limpiarFrente(); tabla.salir(); },
    caja() { return st.cajas[st.vista || 'vista'].clone(); },
  };
}
