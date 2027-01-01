// D5 · Del completo a las moléculas (1.7.0, OA 20), la vista «Receta» de Reactivo limitante. Una mesa de once con panes, vienesas y tomate: se arman
// completos hasta que algo se acaba. La misma mesa se repite con moléculas, fila por fila: el pan es N₂, las vienesas son H₂ y una línea une cada
// par. Todo sale de completos_calc.js. Reemplaza al sándwich de la 1.6.0: sus enlaces y QR siguen abriendo aquí (.cp-antes). Usa el kit (kit_*.js).
import * as THREE from 'three';
import { h, segmentado, reproductor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { LIVIANO } from '../../dispositivo.js';
import { nivelMovimiento } from '../../accesibilidad.js';
import { copias, juntar, torno, mesa as tabla } from '../../piezas.js';
import { azar, enTramo } from './reac_comun.js';
import { COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { TOPE, PARTE, ECUACION, RECETA_TXT, mesa, loQueSobra, errorDe, altoDe, lugares } from './completos_calc.js';
import { lectura, perilla, cantidades } from './kit_medidor.js';
import { enSuLugar, MARCA } from './kit_lupa.js';
import { fondoDe } from './kit_diorama.js';
import { temaActual } from '../../graficos.js';
import { montaje, prediccion, enLista } from './kit_montaje.js';
import { COMPLETOS } from './retos_m1.js';

// Regla 4: el que tiene menos unidades no siempre limita, y las moléculas no se pegan como el pan con la vienesa
export const ERRORES = {
  'hay-menos': { nombre: 'Menos no siempre limita', efecto: (e) => e.montar({ pan: 4, vienesa: 6, predijo: 'pan' }), seVe: 'Hay menos panes que vienesas, y son panes los que sobran.', explica: 'Cada vez se usan 3 vienesas y 1 pan: 6 vienesas alcanzan para 2 veces y 4 panes, para 4.', corrige: 'Compare las barras, no las unidades.' },
  'se-pegan': { nombre: 'Las moléculas no se pegan', efecto: (e) => e.montar({ pan: 2, vienesa: 6, mol: true, van: 0.3, error: 'se-pegan' }), seVe: 'En la lupa, los enlaces de la primera fila están cortados.', explica: 'El pan con vienesa sigue siendo pan. El N₂ y el H₂ se rompen, sus átomos forman enlaces nuevos y dejan de existir.', corrige: 'Siga la reacción y cuente los átomos: son los mismos.' },
};

/* ---------- la mesa: cada pieza en su lugar, fila por fila ---------- */
const XT = -2.1, XP = -0.85, XV = [0.72, 1.27, 1.82], XC = [-0.95, 1.15], LADOS = LIVIANO ? 9 : 14;
const punta = (r, l) => torno([[0, 0], [r * 0.94, 0], [r, 0.02], [r, l - r * 0.8], [r * 0.72, l - r * 0.24], [r * 0.3, l - 0.01], [0, l]], LADOS); // de un lado, el corte plano; del otro, la punta redonda
const geoMedioPan = () => juntar([[punta(0.21, 0.8), [0, 0.18, 0], [0, 0, Math.PI / 2]], [punta(0.21, 0.8), [0, -0.18, 0], [0, 0, Math.PI / 2]], [new THREE.BoxGeometry(0.62, 0.42, 0.1), [-0.33, 0, -0.14]]]);
const entre = (a, b, k) => a + (b - a) * k, CARNE = '#A8482F', VEGETAL = '#8C9A3C';

export function completos(app, fin) {
  return (tl, zona) => {
    let st = { ...PARTE }, m = mesa(st.pan, st.vienesa), vista = 'comida', vegetal = false, forzado = null, listo = false, clave = '', pasa = 0, van = 0;
    const M = montaje(app, tl, { cerca: 11000,
      aviso: ['estequiometria/limitante#completos', 'estequiometria/limitante'], que: 'la mesa', get caja() { return M && M.alta ? [-5.75, -3.25, 2.75, 2.7] : [-5.75, -3.4, 2.75, 3.35]; }, desde: [2.5, 0, 0.2], titulo: 'La misma mesa, con moléculas', errores: ERRORES, montar,
      lugar: (q) => (q ? { g: [1.5, -3.5], lupa: [0, 3.45, 0.92] } : { g: [-3.15, -0.15, 1.08], lupa: [4.3, 0.15, 1] }), alVer: () => { tRec.visible = !M.alta; },
      foto: () => ({ ...st, mol: vista === 'mol', van: +van.toFixed(2), completos: 2 * Math.floor(van + 0.01), sobra: { ...m.sobra } }), retos: COMPLETOS, estadoReto: () => ({ ...st, mol: vista === 'mol', fin: rep.estado().fin }),
      dice: { n2: '<b>Nitrógeno</b>: hace el papel del pan. Se necesita 1 cada vez.', h2: '<b>Hidrógeno</b>: hace el papel de las vienesas. Se necesitan 3 cada vez.', nh3: '<b>Amoníaco</b>: lo que sale. Sus átomos venían del N₂ y del H₂.' },
    }), { g } = M, quieta = () => nivelMovimiento() === 0;

    const base = new THREE.Group(); base.rotation.x = Math.PI / 2; base.position.z = -0.24; g.add(base); tabla(tl, { ancho: 5.3, fondo: 5, alto: 0.22, padre: base });
    const objs = (n) => Array.from({ length: n }, () => new THREE.Object3D()), mCarne = tl.mat({ color: CARNE, roughness: 0.45 }), mPan = tl.mat({ color: '#D9984C', roughness: 0.8 }), mTomate = tl.mat({ color: '#E0362C', roughness: 0.35 });
    const gPan = tl.guardar(geoMedioPan()), gVien = tl.guardar(punta(0.14, 0.5)), gTom = tl.guardar(juntar([[new THREE.SphereGeometry(0.27, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10)]]));
    const P = { o: objs(2 * TOPE.pan), c: copias(tl.guardar, gPan, mPan, 2 * TOPE.pan, g) }, V = { o: objs(2 * TOPE.vienesa), c: copias(tl.guardar, gVien, mCarne, 2 * TOPE.vienesa, g) }, T = copias(tl.guardar, gTom, mTomate, 5, g), picado = copias(tl.guardar, new THREE.BoxGeometry(1, 1, 1), mTomate, 48, g);
    const S = { o: objs(TOPE.pan + TOPE.vienesa), c: copias(tl.guardar, new THREE.RingGeometry(0.9, 1, LIVIANO ? 26 : 40), tl.basico({ color: (MARCA[temaActual()] || MARCA.claro)[0], toneMapped: false }), TOPE.pan + TOPE.vienesa, g) }; // lo que sobra lleva aro, igual que en la lupa

    /* ---------- las barras: para cuántas veces alcanza cada ingrediente. Lo usado se achica ---------- */
    const QUE = ['pan', 'vienesa', 'tomate'], XB = [-5.2, -4.25, -3.3], PISO = -1.55, barras = [mPan, mCarne, mTomate].map((q) => copias(tl.guardar, new THREE.BoxGeometry(0.62, 0.4, 0.3), q, 5, g));
    const icono = (geo, mat, x, y, giro, e) => { const o = tl.malla(geo, mat, x, y, 0, g); o.rotation.z = giro; o.scale.setScalar(e); return o; };
    icono(gPan, mPan, XB[0], -2.05, 0, 0.45); icono(gPan, mPan, XB[0], -2.05, Math.PI, 0.45); icono(gVien, mCarne, XB[1], -2.05, Math.PI / 2, 0.75); icono(gVien, mCarne, XB[1], -2.05, -Math.PI / 2, 0.75); icono(gTom, mTomate, XB[2], -2.05, 0, 0.85);
    const tB = XB.map((x) => tl.cartel(' ', 0.44, x, 0, 0.3, {}, g)), tLim = tl.cartel('Limita', 0.42, 0, -2.62, 0.3, COLOR_ROJO, g), tVeces = tl.cartel('Alcanza para…', 0.42, XB[1], 1.85, 0.3, {}, g), tRec = tl.cartel(RECETA_TXT, 0.44, 0, 2.95, 0.3, COLOR_FUERTE, g), tRes = tl.cartel(' ', 0.46, 0.3, -2.72, 0.3, {}, g); tRes.center.set(0.5, 1); // crece hacia abajo: en el celular no toca la tabla
    M.letras(...tB, tLim, tVeces, tRec, tRes);
    // las líneas de puntos que unen cada ingrediente con su molécula, en la fila que se está armando
    const PUNTOS = 15, hilos = copias(tl.guardar, juntar([[new THREE.SphereGeometry(1, 7, 5)]]), tl.basico({ color: fondoDe()[1], toneMapped: false }), 4 * PUNTOS, tl.raiz), _a = new THREE.Vector3(), _b = new THREE.Vector3();

    /* ---------- controles ---------- */
    const rep = reproductor({ pasos: [{ t: 'Armar', dur: 2.5 }], accion: { texto: 'Armar', icono: IC.play } });
    const cuantos = (k, etiqueta, uno, varios) => perilla({ etiqueta, nombre: `Cuántos ${varios}`.replace('Cuántos vien', 'Cuántas vien'), min: 1, max: TOPE[k], paso: 1, valor: st[k], texto: (v) => `${v} ${v === 1 ? uno : varios}`, menos: `Quitar ${k === 'pan' ? 'un pan' : 'una vienesa'}`, mas: `Agregar ${k === 'pan' ? 'un pan' : 'una vienesa'}`, alCambiar: (v) => { if (v !== st[k]) poner({ [k]: v }); } });
    const kP = cuantos('pan', 'Panes', 'pan', 'panes'), kV = cuantos('vienesa', 'Vienesas', 'vienesa', 'vienesas'), C = cantidades([kP, kV], 'Lo que hay en la mesa');
    // en el celular no esperan en una hoja: de pie van sobre la barra y, acostado, al costado derecho
    const alojar = () => { const lado = app.compacto() && app.raiz.clientWidth > app.raiz.clientHeight; C.casa.className = `kp-casa kp-fija${lado ? ' kp-costado' : ''}`; if (lado) { if (C.casa.parentElement !== app.centro) app.centro.append(C.casa); } else if (C.casa.parentElement === app.centro) document.getElementById('barra').before(C.casa); };
    const segV = segmentado([['comida', 'Con completos'], ['mol', 'Con moléculas']], vista, (v) => ver1(v)), segT = segmentado([['carne', 'De carne'], ['vegetal', 'Vegetales']], 'carne', (v) => { vegetal = v === 'vegetal'; mCarne.color.set(vegetal ? VEGETAL : CARNE); app.despertar(); });
    const pre = prediccion(app, 'Se acaba primero', 'Predigo que se acaba primero', [['pan', 'El pan'], ['vienesa', 'Las vienesas'], ['juntos', 'Los dos']]);
    // los controles del sándwich (1.6.0), fuera de la vista: un enlace o un QR de entonces los busca por su nombre. 8 panes y 2 láminas son 4 y 6
    const viejo = (ops, v, f) => { const s = segmentado(ops.map((q) => [q, q]), v, f); s.querySelectorAll('button').forEach((b, i) => { b.dataset.clave = ops[i]; b.tabIndex = -1; }); return s; };
    const aP = viejo(['2', '4', '6', '8'], '8', (v) => poner({ pan: +v / 2 })), aV = viejo(['1', '2', '3', '4'], '2', (v) => poner({ vienesa: 3 * v })), antes = h('div', { class: 'cp-antes', 'aria-hidden': 'true', 'data-quedar': '' }, aP, aV);
    zona.append(
      texto('Un pan largo se corta en dos. Con <b>1 pan</b>, <b>3 vienesas</b> y un tomate salen <b>2 completos</b>, cada uno con vienesa y media. ¿Cuántos alcanzan a salir?'),
      antes, h('div', { 'data-dock': '' }, segV), pre.el, h('div', { 'data-dock': '' }, rep), h('div', { 'data-dock': '', 'data-guarda': '' }, h('span', { class: 'dk-t' }, 'Vienesas'), segT), M.boton, M.notaCasa, M.ecH,
      texto('Cada barra dice para cuántas veces alcanza ese ingrediente. La más corta manda: ese es el <b>limitante</b>, aunque haya más unidades de él.'),
      texto('De carne o vegetales, la cuenta es la misma: importa cuántas hay.', 'suave'));

    /* ---------- lo que se hace ---------- */
    const decirInicio = () => M.inicio(fin, vista === 'mol' ? '<b>El pan es N₂ y las vienesas, H₂.</b> Siga las líneas de puntos y apriete <b>Reaccionar</b>.' : 'Prediga qué se acaba primero y apriete <b>Armar</b>.');
    function ver1(v) { vista = v; if (v === 'mol') M.capas.avanzar(1); else M.capas.volver(); poner({}, false); }
    function poner(c, toca = true) {
      st = { ...st, ...c }; m = mesa(st.pan, st.vienesa); forzado = null; listo = false; clave = ''; van = 0; kP.poner(st.pan); kV.poner(st.vienesa); aP.poner(String(2 * st.pan)); aV.poner(st.vienesa % 3 ? null : String(st.vienesa / 3)); segV.poner(vista); pre.borrar();
      rep.configurar([{ t: 'Armar', dur: Math.max(2.5, 1.2 * m.veces) }], { texto: vista === 'mol' ? 'Reaccionar' : 'Armar', icono: IC.play });
      const [A, B] = lugares(m), s = ['pan', 'vienesa'].map((k, i) => [i ? 'h2' : 'n2', m.sobra[k], 'sobra']).filter((q) => q[1]);
      M.L.receta({ antes: A.map(([k, L]) => [k, L.length]), despues: B.map(([k, L]) => [k, L.length]), marcas: { despues: s }, plan: enSuLugar([A, B], 3, 0.54, m.veces) });
      if (toca) M.capas.avanzar(1); app.ficha.ocultar(); ver(); decirInicio(); app.despertar();
    }
    /** deja la mesa como la pide un reto o un error, ya armada. van: hasta dónde; sin él, hasta el final */
    function montar({ pan = st.pan, vienesa = st.vienesa, mol = false, van: q = null, predijo = null, error = null }) {
      vista = mol ? 'mol' : 'comida'; poner({ pan, vienesa }, false); M.capas.avanzar(mol ? 2 : 1); pasa = 1; forzado = error || errorDe(m, predijo); rep.fijar(q === null ? 1e6 : (rep.estado().total * q) / Math.max(1, m.veces)); ver();
    }
    const y = (i) => 3 * altoDe(i, m.filas), paso = (i) => (i < m.veces ? Math.min(1, Math.max(0, van - i)) : 0);
    function piezas(fin_) {
      P.o.forEach((o, j) => {
        const i = j >> 1, d = j % 2, s = d ? 1 : -1; o.visible = i < st.pan; if (!o.visible) return; const k = paso(i), b = enTramo(k, 0.2, 0.5);
        o.position.set(entre(XP + s * 0.1 * enTramo(k, 0.03, 0.2), XC[d] - s * 0.48, b), y(i), 0.5 * Math.sin(Math.PI * b)); o.rotation.z = d ? Math.PI : 0; o.scale.setScalar(1 + 0.2 * b);
      });
      V.o.forEach((o, j) => {
        const v = j >> 1, d = j % 2, i = Math.floor(v / 3), c = v % 3, s = d ? -1 : 1; o.visible = v < st.vienesa; if (!o.visible) return; const k = enTramo(paso(i), 0.3 + 0.08 * c, 0.62 + 0.08 * c);
        o.position.set(entre(XV[c], XC[d] + [-0.28, 0.28, 0][c] - s * 0.27, k), y(i) + s * 0.05 * enTramo(paso(i), 0.1, 0.3) * (1 - k), entre(0, c === 2 ? 0.36 : 0.17, k) + 0.7 * Math.sin(Math.PI * k)); o.rotation.z = (d ? Math.PI : 0) - (Math.PI / 2) * k; o.scale.setScalar(1 + 0.08 * k);
      });
      P.c.seguir(P.o); V.c.seguir(V.o); T.poner((i) => { const k = 1 - enTramo(paso(i), 0.55, 0.75); return k > 0.02 ? [XT, 1.9 - 0.95 * i, 0.05, k] : null; });
      picado.poner((i) => { const q = Math.floor(i / 6), f = q >> 1, k = enTramo(paso(f), 0.72, 0.94); return k > 0.02 ? [XC[q % 2] + (azar(i, 1) - 0.5) * 0.95, y(f) + (azar(i, 2) - 0.5) * 0.34, 0.42 + 0.08 * azar(i, 3), 0.115 * k] : null; });
      S.o.forEach((o, j) => { const pan = j < TOPE.pan, q = pan ? j : j - TOPE.pan, i = pan ? q : Math.floor(q / 3); o.visible = fin_ && (pan ? q < st.pan && q >= m.veces : q < st.vienesa && q >= 3 * m.veces); if (o.visible) { o.position.set(pan ? XP : XV[q % 3], y(i), 0.3); o.scale.set(pan ? 1.02 : 0.27, 0.58, 1); } }); S.c.seguir(S.o);
      barras.forEach((b, i) => b.poner((j) => (j < m.alcanza[QUE[i]] ? [XB[i], PISO + 0.46 * j, 0, j >= m.alcanza[QUE[i]] - Math.floor(van + 0.01) ? 0.5 : 1] : null)));
    }
    // de la comida a su molécula, en la fila que toca: 4 líneas antes de reaccionar y 2 después
    function lineas() {
      if (!M.pista.lupa || pasa <= 0) { hilos.poner(() => null); return; }
      const i = Math.max(0, Math.min(Math.floor(van), m.veces - 1)), f = altoDe(i, m.filas), L = paso(i) > 0.55 ? XC.map((x, d) => [x, d ? 0.34 : -0.34]) : [...(i < st.pan ? [[XP, -0.42]] : []), ...XV.filter((_, c) => 3 * i + c < st.vienesa).map((x, c) => [x, 0.07 + 0.235 * c])];
      const D = L.map(([x, lx]) => [g.localToWorld(_a.set(x, 3 * f + 0.2, 0.4)).clone(), M.L.g.localToWorld(_b.set(3 * lx, 3 * f + 0.26, 0.45)).clone()]), sube = M.alta ? 0.2 : 1.05, ec = M.alta && M.pista.ec ? M.tEc.getWorldPosition(_a).clone() : null; // de pie la ecuación queda en el camino: ahí no van puntos
      hilos.poner((n) => { const q = Math.floor(n / PUNTOS), k = ((n % PUNTOS) + 0.5) / PUNTOS; if (q >= D.length || k > pasa) return null; const [a, b] = D[q], c = 4 * k * (1 - k), yy = entre(a.y, b.y, k) + sube * c; if (ec && Math.abs(yy - ec.y) < 0.4) return null; return [entre(a.x, b.x, k), yy, entre(a.z, b.z, k) + 1.1 * c, 0.055]; });
    }
    // todo lo que se ve sale del mismo estado; solo se dibuja si algo cambió
    function ver() {
      const s = rep.estado(), v = (m.veces * s.t) / s.total; van = s.fin ? m.veces : quieta() ? Math.floor(v) : v;
      if (quieta()) { if (forzado === 'se-pegan') van = v; pasa = 1; }
      const q = M.L.g.quaternion, c = `${st.pan}|${st.vienesa}|${van.toFixed(3)}|${s.fin}|${M.pista.lupa}|${M.alta}|${M.baja}|${pasa.toFixed(2)}|${q.x.toFixed(3)}|${q.y.toFixed(3)}`; if (c === clave) return; clave = c;
      piezas(s.fin); M.L.poner(m.veces ? van / m.veces : s.fin ? 1 : 0); lineas();
      const hechos = 2 * Math.floor(van + 0.01), mol = M.pista.lupa && vista === 'mol'; QUE.forEach((k, i) => { tl.escribir(tB[i], String(m.alcanza[k])); tB[i].position.y = PISO + 0.46 * m.alcanza[k] + 0.12; });
      tLim.visible = s.fin && !!m.limita; if (m.limita) tLim.position.x = XB[QUE.indexOf(m.limita)];
      const dice = (n, k) => `${n} ${k ? 'NH₃' : n === 1 ? 'completo' : 'completos'}`; tl.escribir(tRes, s.fin ? `${dice(m.completos)} · ${loQueSobra(m)}` : hechos ? `Van ${dice(hechos)}` : `${st.pan} ${st.pan === 1 ? 'pan' : 'panes'} y ${st.vienesa} ${st.vienesa === 1 ? 'vienesa' : 'vienesas'}`);
      const w = Math.floor(van + 0.01), hay = [['n2', st.pan - w], ['h2', st.vienesa - 3 * w], ['nh3', 2 * w]].filter((x) => x[1]); M.contar(s.fin ? `${dice(m.completos, true)} · ${loQueSobra(m, true)}` : `Hay ${enLista(hay)}`);
      M.ecuacion(ECUACION, `${RECETA_TXT} · ${ECUACION}${mol && s.fin && m.veces ? ` · ${m.veces} ${m.veces === 1 ? 'vez' : 'veces'}: ${m.veces} N₂ + ${3 * m.veces} H₂ → ${m.completos} NH₃` : ''}`);
      R.forEach((r, i) => { const k = QUE[i], n = [st.pan - w, st.vienesa - 3 * w, m.alcanza.tomate - w][i]; r.poner(n); r.decir(!s.fin ? 'En la mesa' : k === m.limita ? '▲ Limita' : n ? (n > 1 ? 'Sobran' : 'Sobra') : 'Se acabó'); });
    }
    const R = [['Panes', TOPE.pan], ['Vienesas', TOPE.vienesa], ['Tomates', 5]].map(([nombre, max]) => lectura({ nombre, unidad: '', min: 0, max, d: 0 }));
    M.listo({ medidores: R, nota: 'Lo que queda. Las barras dicen para cuántas veces alcanza.', alojar }); // sin número grande: el resultado está al pie de la mesa
    if (quieta()) { vista = 'mol'; M.capas.avanzar(1); } // con «Necesito calma», las dos mesas a la vez desde el comienzo
    poner({}, false);

    app.extra.vida = {
      parte: 'receta', entrada: () => ({ panes: st.pan, vienesas: st.vienesa }), estado: () => (m.limita ? 'sobra' : 'exacta'), limita: () => (m.limita ? [m.limita] : []), forma: () => m.completos, sobra: () => ({ ...m.sobra }), t: () => rep.estado().t,
      vista: () => vista, vegetal: () => vegetal, hilos: () => (hilos.malla.visible ? hilos.malla.count : 0), prediccion: () => pre.fija, poner, ...M.vida,
    };
    return {
      caja: M.caja, dir: M.dir, alPasar: M.pasar, alTocar: M.tocar,
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); M.colocar(); const s = rep.actualizar(dt); pre.seguir(s.nuevo);
        if (!M.pista.lupa) pasa = 0; else if (pasa < 1) { pasa = quieta() ? 1 : Math.min(1, pasa + dt / 1.2); app.despertar(); }
        M.L.mirar(app.camera); ver(); M.nota.poner(forzado === 'se-pegan' && !s.andando ? forzado : s.fin ? forzado || errorDe(m, pre.fija) : null);
        if (s.fin && !listo) {
          listo = true; const mol = vista === 'mol', quien = { pan: ['el pan', 'el N₂'], vienesa: ['las vienesas', 'el H₂'] }, r = m.limita; if (mol) M.capas.avanzar(2);
          fin.decir(`<b>${m.completos ? `Salen ${m.completos} ${mol ? 'NH₃' : 'completos'}` : 'No alcanza para ninguno'} y ${loQueSobra(m, mol)}.</b>${pre.dice(r || 'juntos', (k) => ({ pan: 'el pan', vienesa: 'las vienesas', juntos: 'los dos' })[k])} ${mol ? `${r ? `Limita ${quien[r][1]}, igual que ${quien[r][0]} en la mesa.` : 'Como en la mesa, se acaban juntos.'}` : r ? `Limita${r === 'pan' ? ' el pan' : 'n las vienesas'}. Siga con <b>Con moléculas</b>.` : 'Se acaban juntos. Siga con <b>Con moléculas</b>.'}`);
          fin.preguntar(mol ? 'analogia' : 'receta');
        }
        if (!s.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { C.quitar(); M.salir(); },
    };
  };
}
