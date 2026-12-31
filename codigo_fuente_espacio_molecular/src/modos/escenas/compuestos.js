// Compuestos iónicos y covalentes en la práctica: disolver, probar si conducen la electricidad y calentar.
import * as THREE from 'three';
import { crearChoques } from '../../choques3d_calc.js';
import { h, seccion, boton, aviso, controlesPantalla } from '../../ui.js';
import { GEO, cambiarTexto, spriteTexto, estiloSimbolo, alFrente } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd, liberarGrupo } from '../comun.js';
import { suave, miniMolecula, bolita, texturaSuave, colorDe } from './util.js';
import { mesa, vasoPrecipitado, ampolleta, mechero, tripode, fuegoEnCapas, velo, lupa as lupaKit, envase, zonaToque, CRISTAL, geoGota, cajita, manga, torno, juntar, enLiquido, ORDEN_DENTRO } from '../../piezas.js';
import { unir } from '../../paisaje.js';
import { copias, enUna, matAtomos, ESFERA_MINI } from './enjambre.js';
import { sonido } from '../../sonido.js';

const SUST = {
  sal: { n: 'Sal de mesa', f: 'NaCl', enlace: 'iónico', color: '#F4F6F8', solido: true, iones: [['Na', '+', 0.28], ['Cl', '−', 0.42]], conduce: true, aguaColor: null,
    calor: 'No se funde en el mechero: la sal necesita 801 °C para fundirse.', tMax: 300, cambio: 'nada' },
  glucosa: { n: 'Glucosa (un azúcar)', f: 'C₆H₁₂O₆', enlace: 'covalente', color: '#FBFBF7', solido: true, mol: 'glucosa', conduce: false, aguaColor: null,
    calor: 'Se funde a 146 °C y luego se carameliza (se pone café).', tMax: 190, cambio: 'carameliza' },
  etanol: { n: 'Alcohol (etanol)', f: 'C₂H₅OH', enlace: 'covalente', color: '#E9F3FB', solido: false, mol: 'etanol', conduce: false, aguaColor: null,
    calor: 'Hierve a 78 °C: se evapora muy rápido.', tMax: 85, cambio: 'evapora' },
  cuso4: { n: 'Sulfato de cobre(II)', f: 'CuSO₄', enlace: 'iónico', color: '#2E7BE6', solido: true, iones: [['Cu', '2+', 0.3], ['so4', '2−', 0.5]], conduce: true, aguaColor: '#0F72D6',
    calor: 'Pierde el agua de sus cristales y queda blanco, pero no se funde: recién se descompone sobre 500 °C.', tMax: 300, cambio: 'blanquea' },
};
const ION = { Na: 'Na⁺', Cl: 'Cl⁻', Cu: 'Cu²⁺', so4: 'SO₄²⁻' };
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const PRUEBAS = [['dis', 'Disuelve'], ['con', 'Conduce'], ['cal', 'Al calentar']];

export function escenaCompuestos(app, grupo) {
  const st = { sel: 'sal', arrastre: null, disuelto: 0, disolviendo: false, conduciendo: false, calentando: false, temp: 20, k: 0, res: {}, t: 0 };
  Object.keys(SUST).forEach(s => { st.res[s] = {}; });
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const kit = { raiz, guardar: (x) => { des.push(x); return x; } }; // el kit de laboratorio (piezas.js) suelta sus cosas por aquí
  const poner = (geo, m, x = 0, y = 0, z = 0, padre = raiz) => { const o = new THREE.Mesh(kit.guardar(geo), m); o.position.set(x, y, z); padre.add(o); return o; };
  // lo que se toca: zonas que no se ven, más cómodas que la pieza
  const tocables = [], toca = (o, que) => { o.userData.toca = que; tocables.push(o); return o; };

  const Y0 = -2.42, VX = -5.2, CX = -0.6;
  mesa(kit, { ancho: 17, fondo: 6, alto: 0.35, x: -1.2, y: Y0, apoyos: [[VX + 1.2, 0, 1.35], [CX + 1.2, 0, 1, 1], ...[0, 1, 2, 3].map((i) => [2.9 + i * 1.25, 2.1, 0.42])] });

  /* vaso con agua, electrodos y ampolleta */
  const vaso = vasoPrecipitado(kit, { r: 1.35, alto: 3, x: VX, y: Y0, opacidad: 0.36 });
  const matAgua = vaso.liq.mat, AGUA = '#B9D8EF'; matAgua.color.set(AGUA); vaso.liq.malla.visible = true; vaso.liq.nivel(2.25);
  const muestraVaso = new THREE.Group(); raiz.add(muestraVaso);
  const etVaso = letrero('Vaso con agua', 0.45); etVaso.position.set(VX, Y0 - 0.55, 1.6); raiz.add(etVaso);
  const eqCon = new THREE.Group(); raiz.add(eqCon);
  const oscuro = mat({ color: '#4A5568', metalness: 0.4, roughness: 0.5 });
  poner(juntar([-0.55, 0.55].map((dx) => [new THREE.CylinderGeometry(0.085, 0.085, 2.6, 16), [dx, 1.9, 0]])), oscuro, VX, Y0, 0, eqCon); // dos barras de grafito
  poner(torno([[0, 0], [0.3, 0], [0.33, 0.04], [0.29, 0.2], [0.25, 0.22]]), oscuro, VX, Y0 + 4.4, 0, eqCon);
  const foco = ampolleta(kit, { x: VX, y: Y0 + 4.52, escala: 0.85, padre: eqCon }); // apagada no brilla: se enciende solo con corriente
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFD34D', transparent: true, opacity: 0, depthWrite: false })); des.push(halo.material); halo.scale.setScalar(2.6); halo.position.set(VX, Y0 + 5.45, 0); halo.visible = false; eqCon.add(halo);
  // pila: el borne + va hacia el electrodo de la derecha, como en la lupa
  const acostado = [0, 0, -Math.PI / 2];
  poner(unir([{ geo: new THREE.CylinderGeometry(0.34, 0.34, 0.6, 28), tono: '#33405A', en: [-0.18, 0, 0], giro: acostado }, { geo: new THREE.CylinderGeometry(0.34, 0.34, 0.32, 28), tono: '#D9A441', en: [0.28, 0, 0], giro: acostado }, { geo: new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), tono: '#B4BCC8', en: [0.48, 0, 0], giro: acostado }]),
    mat({ vertexColors: true, metalness: 0.25, roughness: 0.4 }), VX + 2, Y0 + 4.4, 0, eqCon);
  const cable = (...p) => [manga(p.map(([x, y]) => [x, y, 0]), 0.045, 8, p.length * 6)];
  poner(juntar([
    cable([-0.55, 3.15], [-0.55, 3.7], [-0.52, 4.15], [-0.42, 4.42], [-0.28, 4.48]),
    cable([0.28, 4.48], [0.5, 4.42], [0.9, 4.4], [1.52, 4.4]),
    cable([2.5, 4.4], [2.72, 4.4], [2.86, 4.33], [2.9, 4.2]),
    cable([2.9, 3.6], [2.88, 3.48], [2.74, 3.4], [1.8, 3.38], [0.8, 3.38], [0.6, 3.32], [0.55, 3.15]),
  ]), mat({ color: '#C2453B', roughness: 0.55 }), VX, Y0, 0, eqCon);
  // interruptor del circuito (se toca para cerrarlo)
  const inter = new THREE.Group(); inter.position.set(VX + 2.9, Y0 + 3.9, 0); eqCon.add(inter);
  poner(cajita(0.5, 0.7, 0.5, 0.07), oscuro, 0, 0, 0, inter); toca(zonaToque(kit, 1.1, 1.2, 0.9, inter), () => conducir());
  const palanca = new THREE.Mesh(GEO.cil, mat({ color: '#E0571F', roughness: 0.4 })); palanca.scale.set(0.07, 0.6, 0.07); palanca.position.set(0, 0, 0.3); palanca.rotation.x = 0.7; inter.add(palanca);
  const etInt = letrero('Interruptor', 0.38); etInt.position.set(VX + 2.9, Y0 + 3.15, 0.5); eqCon.add(etInt);

  /* cápsula de porcelana sobre el trípode y el mechero */
  const quemador = mechero(kit, { x: CX, y: Y0, escala: 0.5, manguera: [[-0.85, 0.48, 0], [-1.35, 0.42, -0.1], [-1.9, 0.12, -0.6], [-2.3, 0.1, -2], [-2.4, 0.1, -4], [-2.4, 0.1, -6]] });
  quemador.aire(1);
  tripode(kit, { x: CX, y: Y0, r: 1, alto: 2.2 });
  const llama = fuegoEnCapas(kit, ['#2458E6', '#4F8CFF', '#A9D4FF'], { x: CX, y: quemador.boca + 0.04, escala: 0.5 });
  const Y_CAP = Y0 + 2.22;
  poner(torno([[0, 0], [0.3, 0], [0.66, 0.07], [0.9, 0.2], [0.97, 0.28], [1, 0.3], [0.94, 0.31], [0.86, 0.22], [0.64, 0.11], [0.28, 0.05], [0, 0.05]]), mat({ color: '#F2F0EA', roughness: 0.35 }), CX, Y_CAP, 0);
  toca(zonaToque(kit, 2.1, 3, 2, raiz, CX, Y0 + 1.45, 0), () => calentar());
  // la muestra: un montoncito de cristales con su forma (cubos la sal, granos el azúcar, prismas el sulfato) o un poco de líquido
  const monton = (tipo, n, radio, alto, r) => juntar(Array.from({ length: n }, (_, i) => { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996; return [CRISTAL[tipo](), [Math.cos(a) * q * radio, r * 0.7 + alto * (1 - q * q), Math.sin(a) * q * radio], [i * 0.7, i * 1.3, i * 0.4], r]; }));
  const FORMA = { sal: () => monton('cubo', 30, 0.4, 0.26, 0.085), glucosa: () => monton('grano', 44, 0.42, 0.26, 0.075), cuso4: () => monton('prisma', 20, 0.4, 0.24, 0.12), etanol: geoGota };
  const muestras = Object.fromEntries(Object.entries(SUST).map(([k, d]) => [k, { geo: kit.guardar(FORMA[k]()), mat: enLiquido(mat({ color: d.color, roughness: d.solido ? 0.35 : 0.08, flatShading: d.solido, opacity: d.solido ? 1 : 0.6 })) }]));
  const cap = new THREE.Mesh(muestras.sal.geo, mat({ color: '#FFFFFF', roughness: 0.4, flatShading: true })); cap.position.set(CX, Y_CAP + 0.05, 0); raiz.add(cap);
  const charco = poner(torno([[0, 0], [0.5, 0.02], [0.92, 0.09], [1, 0.13], [0.94, 0.17], [0.6, 0.19], [0, 0.2]]), mat({ color: '#E9F3FB', roughness: 0.12, transparent: true, opacity: 0.6 }), CX, Y_CAP + 0.05, 0); // líquido o sustancia fundida
  const termo = letrero('20 °C', 0.55); termo.position.set(CX + 0.3, Y0 + 3.6, 0.6); raiz.add(termo);
  const etCap = letrero('Cápsula sobre el mechero', 0.45); etCap.position.set(CX - 0.35, Y0 - 0.55, 1.6); raiz.add(etCap);
  const vapor = velo(kit, { x: CX, y: Y_CAP + 0.35, ancho: 0.9, alto: 1.9, r: 0.3 });

  /* lupa: lo que pasa con las partículas */
  const LX = 5.2, LY = 1.6, LR = 2.6;
  // gira entera alrededor de su centro para mirar siempre a la cámara
  const grupoL = new THREE.Group(); grupoL.position.set(LX, LY, 0); raiz.add(grupoL);
  lupaKit(kit, { z: -0.5, r: LR, largo: 1.5, angulo: -0.75, disco: '#DCEBFA', padre: grupoL });
  const etL = letrero('Así se ven sus partículas', 0.5); etL.position.set(LX, LY + LR + 0.6, 0); raiz.add(etL);
  const polos = [letrero('−', 0.6, { color: '#1E5BC6' }), letrero('+', 0.6, { color: '#C8323C' })]; polos[0].position.set(-LR + 0.4, 0, 0.2); polos[1].position.set(LR - 0.4, 0, 0.2); polos.forEach(p => { p.visible = false; grupoL.add(p); });
  let parts = [];
  // los cuerpos de las partículas: una sola malla por tipo de ion o de molécula; cada `o` de parts lleva el lugar y el signo
  const matParticula = matAtomos(kit.guardar), cuerpos = {};
  const cuerpoDe = (clave, hacer) => (cuerpos[clave] = cuerpos[clave] || copias(kit.guardar, enUna(hacer(), true, clave === 'glucosa' ? ESFERA_MINI : undefined), matParticula, 16, lupa));
  const seguirCuerpos = () => { for (const [k, c] of Object.entries(cuerpos)) c.seguir(parts.filter((p) => p.tipo === k).map((p) => p.o)); };
  const lupa = new THREE.Group(); lupa.position.set(-LX, -LY, 0); grupoL.add(lupa); // las partículas siguen usando las medidas de la mesa

  /* frascos con las sustancias (se tocan para elegir) */
  const frascos = Object.entries(SUST).map(([k, d], i) => {
    const g = new THREE.Group(); g.position.set(1.7 + i * 1.25, Y0, 2.1); raiz.add(g);
    envase(kit, { forma: d.solido ? 'frasco' : 'botella', r: 0.43, alto: d.solido ? 1.05 : 1.35, contenido: { color: d.solido ? d.color : '#CFE6F7', nivel: d.solido ? 0.55 : 0.5, solido: d.solido, opacidad: 0.4 }, tapa: '#4A5568', etiqueta: null, padre: g });
    const et = letrero(d.f, 0.42); et.position.set(0, -0.55, -0.5); g.add(et);
    toca(zonaToque(kit, 1.1, 1.7, 1, g, 0, 0.75, 0), () => elegir(k));
    return { k, g };
  });
  const elegido = poner(new THREE.TorusGeometry(0.56, 0.05, 8, 36), mat({ color: '#2563D9', roughness: 0.5 }), 0, Y0 + 0.05, 2.1); elegido.rotation.x = Math.PI / 2; // marca el frasco en uso
  const pista = letrero('', 0.5, { color: '#1E5AA8', borde: '#9DB8E8' }); raiz.add(pista);
  function ponerPista() {
    pintarBotones();
    let t = '', p = null;
    if (st.disuelto < 1 && !st.disolviendo) { t = 'Arrastre o toque la muestra para echarla al agua'; p = new THREE.Vector3(VX, Y0 + 6.1, 0); }
    else if (!st.res[st.sel].con) { t = 'Toque el interruptor'; p = new THREE.Vector3(VX + 3.6, Y0 + 5.0, 0); }
    else if (!st.res[st.sel].cal && !st.calentando) { t = 'Toque el mechero para calentar'; p = new THREE.Vector3(CX, Y0 + 4.8, 0); }
    else if (!PRUEBAS.every(([q]) => st.res[st.sel][q])) t = '';
    else { t = 'Toque otro frasco para probar otra sustancia'; p = new THREE.Vector3(3.3, Y0 - 1.2, 2.6); }
    st.conPista = !!t; if (t) { cambiarTexto(pista, t, { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); pista.position.copy(p); }
  }

  /* panel */
  const notaEl = h('div');
  const tbody = h('tbody');
  app.panel.append(
    texto('Toque un <b>frasco</b>, eche la muestra al agua, cierre el <b>interruptor</b> y encienda el <b>mechero</b>. ¿Sus partículas son iones o moléculas?'),
    notaEl,
    seccion('Resultados', h('div', { class: 'tabla-env' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, ''), ...PRUEBAS.map(([, n]) => h('th', {}, n)), h('th', {}, 'Enlace'))), tbody))),
    seccion('Para recordar', lista([
      '<b>Iónicos</b> (sal): sólidos con punto de fusión alto; disueltos o fundidos <b>conducen</b>, porque sus iones se mueven.',
      '<b>Covalentes formados por moléculas</b> (azúcar, alcohol): se funden o hierven a menor temperatura, porque basta con separar unas moléculas de otras; sus enlaces no se rompen. En agua <b>no conducen</b>.',
    ])),
  );

  const bRepetir = boton('Repetir con esta sustancia', () => elegir(st.sel)), bBorrar = boton('Borrar resultados', () => { Object.keys(SUST).forEach(k => { st.res[k] = {}; }); pintarTabla(); elegir(st.sel); });
  controlesPantalla(app, bRepetir, bBorrar);
  // apagados mientras no haya nada que repetir ni que borrar
  function pintarBotones() {
    bRepetir.disabled = !(st.disuelto > 0 || st.disolviendo || st.conduciendo || st.calentando || st.temp > 20);
    bBorrar.disabled = !Object.values(st.res).some((r) => Object.keys(r).length);
  }
  function pintarTabla() {
    tbody.innerHTML = '';
    Object.entries(SUST).forEach(([k, d]) => {
      const r = st.res[k]; const todo = PRUEBAS.every(([p]) => r[p]);
      const c = { dis: r.dis ? 'Sí' : '·', con: r.con ? (d.conduce ? 'Sí' : 'No') : '·', cal: r.cal ? (d.cambio === 'nada' || d.cambio === 'blanquea' ? 'No se funde' : d.cambio === 'evapora' ? 'Hierve' : 'Se funde') : '·' };
      tbody.append(h('tr', { class: todo ? 'ok' : '' }, h('td', { html: `<b>${d.f}</b>` }), ...PRUEBAS.map(([p]) => h('td', {}, c[p])), h('td', {}, todo ? (d.enlace === 'iónico' ? 'Iónico' : 'Covalente') : '¿?')));
    });
  }
  function anotar(p, txt) {
    st.res[st.sel][p] = true; pintarTabla();
    const d = SUST[st.sel];
    notaEl.innerHTML = '';
    notaEl.append(h('div', { class: 'resultado corrido' }, h('p', { html: `<b>${d.n}</b>: ${txt}` })));
    ponerPista();
    if (PRUEBAS.every(([q]) => st.res[st.sel][q])) aviso(`Con las tres pruebas: ${d.n.charAt(0).toLowerCase() + d.n.slice(1)} es un compuesto ${d.enlace}.`, 'ok', 4500, { explica: true });
  }

  const zonaMuestra = zonaToque(kit, 1.2, 0.9, 1.2, raiz); raiz.remove(zonaMuestra); zonaMuestra.position.set(0, 0.2, 0);
  zonaMuestra.userData.toca = () => disolver();
  let choques = null;
  function limpiarLupa() {
    choques = null;
    parts.forEach(p => liberarGrupo(app, p.o)); parts = [];
    while (muestraVaso.children.length) muestraVaso.remove(muestraVaso.children[0]);
  }
  function armarLupa() {
    limpiarLupa();
    const d = SUST[st.sel];
    // muestra sólida en la lupa: una red ordenada (iones) o un montón de moléculas
    if (d.iones) {
      for (let i = 0; i < 16; i++) {
        const [s, q, r] = d.iones[(i + Math.floor(i / 4)) % 2];
        const o = new THREE.Object3D(); if (s === 'so4') cuerpoDe(s, () => miniMolecula('so4', 0.32)); else { cuerpoDe(s, () => bolita(s, 1)); o.scale.setScalar(r); }
        // su símbolo con la carga va pegado a la cara del ion que se ve (como en los átomos): no choca con los de sus vecinos, y las señas de
        // Accesibilidad no escriben otro encima
        cuerpos[s].malla.userData.conSimbolo = true;
        const grande = s === 'so4', sg = alFrente(spriteTexto(ION[s], grande ? 0.34 : 1.05, estiloSimbolo(colorDe(grande ? 'S' : s))), grande ? 0.6 : 1.06);
        sg.userData.minPx = 18; o.add(sg);
        const base = new THREE.Vector3(LX - 1.14 + (i % 4) * 0.76, LY - 1.14 + Math.floor(i / 4) * 0.76, 0);
        o.position.copy(base); lupa.add(o);
        parts.push({ o, tipo: s, base, libre: base.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), 0)), v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), 0), q: q.includes('+') ? 1 : -1 });
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const o = new THREE.Object3D(); cuerpoDe(d.mol, () => miniMolecula(d.mol, d.mol === 'glucosa' ? 0.22 : 0.34));
        const base = d.solido ? new THREE.Vector3(LX - 1.15 + (i % 3) * 1.15, LY - 0.68 + Math.floor(i / 3) * 1.36, 0) : new THREE.Vector3(LX + rnd(-1.6, 1.6), LY + rnd(-1.6, 1.6), 0);
        o.position.copy(base); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); lupa.add(o);
        parts.push({ o, tipo: d.mol, base, v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), 0), q: 0 });
      }
    }
    // iones y moléculas se hacen lugar: ninguno se mete en otro
    choques = crearChoques({ cuerpos: parts.map(({ o, tipo, v }) => { const bolas = cuerpos[tipo].malla.geometry.userData.bolas; return { p: o.position, v, q: bolas.length > 1 ? o.quaternion : null, m: 1, k: o.scale.x, bolas }; }) });
    choques.acomodar();
    // la muestra entera, sobre el vaso (antes de disolver)
    const mv = new THREE.Mesh(muestras[st.sel].geo, muestras[st.sel].mat); mv.renderOrder = ORDEN_DENTRO; st.talla = d.solido ? 1 : 0.32;
    mv.scale.setScalar(st.talla); mv.position.set(VX, Y0 + 3.5, 0); muestraVaso.add(mv); st.mv = mv;
    st.zona = zonaMuestra; mv.add(zonaMuestra); zonaMuestra.scale.setScalar(1 / st.talla);
  }

  function elegir(k) {
    st.sel = k; st.disuelto = 0; st.disolviendo = false; st.conduciendo = false; st.calentando = false; st.temp = 20; st.k = 0;
    const d = SUST[k];
    matAgua.color.set(AGUA); matAgua.opacity = 0.36; polos.forEach(p => { p.visible = false; }); llama.vivir(0, 0); vapor.vivir(0, 0);
    cap.geometry = muestras[k].geo; cap.material.color.set(d.color); cap.scale.setScalar(0.85); cap.visible = d.solido;
    charco.material.color.set('#E9F3FB'); charco.material.opacity = 0.6; charco.scale.setScalar(0.8); charco.visible = !d.solido;
    cambiarTexto(termo, '20 °C', OPT);
    armarLupa(); notaEl.innerHTML = '';
    elegido.position.x = frascos.find((f) => f.k === k).g.position.x;
    palanca.rotation.x = 0.7; ponerPista();
  }
  function disolver() {
    if (st.disuelto >= 1 || st.disolviendo) return;
    st.disolviendo = true; st.cayo = false; st.k = 0; st.y0 = st.mv ? st.mv.position.y : Y0 + 3.6; st.x0 = st.mv ? st.mv.position.x : VX; ponerPista();
  }
  function conducir() {
    sonido.tocar(st.conduciendo ? 'interruptor:no' : 'interruptor');
    if (st.conduciendo) { st.conduciendo = false; palanca.rotation.x = 0.7; polos.forEach(p => { p.visible = false; }); pintarBotones(); return; }
    st.conduciendo = true; st.k = 0; palanca.rotation.x = -0.2; pintarBotones();
    const d = SUST[st.sel];
    if (st.disuelto < 1) aviso('Primero se prueba el agua sola: casi no conduce. Disuelva la sustancia y vuelva a probar.', 'info', 4000);
    else {
      polos.forEach(p => { p.visible = !!d.iones; });
      anotar('con', d.conduce ? 'la ampolleta se enciende: sus <b>iones</b>, con carga, se mueven hacia los electrodos.' : 'la ampolleta no enciende: sus <b>moléculas</b> no tienen carga.');
    }
  }
  function calentar() { if (st.calentando) return; st.calentando = true; st.k = 0; st.temp = 20; ponerPista(); }

  elegir('sal'); pintarTabla();
  encuadrar(app, [-9.7, -3.2, -3], [7.9, 5, 3], [0, 0.22, 1]);

  const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const _p = new THREE.Vector3();
  const objetivo = (ray) => {
    const hit = ray.intersectObjects(st.mv && st.mv.visible ? [...tocables, zonaMuestra] : tocables, false)[0];
    return hit ? hit.object : null;
  };
  const enMarcha = () => st.disolviendo || st.calentando;
  const terminar = () => { for (let g = 0; g < 900 && enMarcha(); g++) escena.actualizar(1 / 60, st.t); };
  Object.assign(app.ganchos, {
    // el ensayo completo desde cero: la sal al agua, el interruptor, el mechero y al final el azúcar
    momento: (k) => {
      Object.keys(SUST).forEach((s) => { st.res[s] = {}; });
      elegir('sal'); pintarTabla();
      if (k >= 2) disolver();
      if (k >= 3) { terminar(); conducir(); }
      if (k >= 4) calentar();
      if (k >= 5) { terminar(); elegir('glucosa'); disolver(); terminar(); conducir(); }
    },
    corriendo: enMarcha,
    completar: terminar,
  });
  const escena = {
    alPasar(ray) { return !!objetivo(ray); },
    alPresionar(ray) {
      const o = objetivo(ray);
      if (!o || o !== zonaMuestra || st.disolviendo || !ray.ray.intersectPlane(PLANO, _p)) return false;
      st.arrastre = { off: st.mv.position.clone().sub(_p), meta: st.mv.position.clone() };
      return true;
    },
    alArrastrar(ray) { if (st.arrastre && ray.ray.intersectPlane(PLANO, _p)) st.arrastre.meta.copy(_p).add(st.arrastre.off); },
    alSoltar() {
      if (!st.arrastre) return; st.arrastre = null;
      if (Math.abs(st.mv.position.x - VX) < 1.6 && st.mv.position.y < Y0 + 4.5) disolver();
    },
    alTocar(ray) {
      const o = objetivo(ray);
      if (o) o.userData.toca();
    },
    actualizar(dt, t) {
      grupoL.quaternion.copy(app.camera.quaternion);
      st.t += dt; st.k += dt;
      pista.visible = st.conPista && !app.ajustes.docente; // en la sala mandan los momentos
      if (st.arrastre && st.mv) st.mv.position.lerp(st.arrastre.meta, Math.min(1, dt * 16));
      const d = SUST[st.sel];
      // disolver: la muestra cae al agua y se deshace; en la lupa, las partículas se separan
      if (st.disolviendo) {
        const mv = st.mv;
        if (mv) {
          const cae = Math.min(1, st.k / 0.6);
          mv.position.y = st.y0 + (Y0 + (d.solido ? vaso.fondo + 0.02 : 1.3) - st.y0) * suave(cae); mv.position.x = st.x0 + (VX - st.x0) * suave(cae);
          if (cae >= 1 && !st.cayo) { st.cayo = true; sonido.tocar('gota'); if (d.solido) sonido.tocar('cristal'); } // disolver no suelta gas: sin burbujas
          if (cae >= 1) { st.disuelto = Math.min(1, st.disuelto + dt / 2.2); mv.scale.multiplyScalar(1 - dt * 1.2); }
        }
        if (d.aguaColor) { matAgua.color.set(AGUA).lerp(new THREE.Color(d.aguaColor), st.disuelto); matAgua.opacity = 0.36 + 0.04 * st.disuelto; } // nunca más opaca: adentro hay cristales
        if (st.disuelto >= 1) {
          st.disolviendo = false; if (mv) mv.visible = false;
          anotar('dis', d.iones ? 'se disuelve: el agua separa los <b>iones</b> de la red y quedan sueltos.' : d.solido ? 'se disuelve: el agua separa las <b>moléculas</b>, pero cada molécula queda entera.' : 'se mezcla con el agua: sus <b>moléculas</b> quedan repartidas entre las del agua.');
        }
      }
      const libre = st.disuelto;
      parts.forEach(p => {
        if (libre > 0) {
          // movimiento al azar dentro de la lupa; si hay corriente, los iones van hacia el electrodo de signo contrario
          const tira = st.conduciendo && libre >= 1 && p.q ? -p.q * 0.9 : 0;
          p.v.x += (Math.random() - 0.5) * dt * 6 + tira * dt * 3; p.v.y += (Math.random() - 0.5) * dt * 6;
          p.v.multiplyScalar(0.97);
          const pos = p.o.position;
          const objetivo = new THREE.Vector3(pos.x + p.v.x * dt, pos.y + p.v.y * dt, 0);
          const rel = objetivo.clone().sub(new THREE.Vector3(LX, LY, 0));
          const tope = LR - (d.mol === 'glucosa' ? 0.8 : 0.45); // la molécula entera queda dentro de la lupa
          if (rel.length() > tope) { rel.setLength(tope); p.v.multiplyScalar(-0.6); }
          const fin = rel.add(new THREE.Vector3(LX, LY, 0));
          pos.lerp(fin, Math.min(1, libre));
          if (st.conduciendo && libre >= 1 && p.q && Math.abs(pos.x - LX) > LR - 0.8) { pos.x = LX - Math.sign(pos.x - LX) * (LR - 0.9); }
        } else if (!d.solido) {
          p.o.position.x += Math.sin(t * 1.3 + p.base.y * 3) * dt * 0.3; p.o.position.y += Math.cos(t * 1.1 + p.base.x * 3) * dt * 0.3;
        } else p.o.position.copy(p.base).add(new THREE.Vector3(Math.sin(t * 6 + p.base.x * 5) * 0.03, Math.cos(t * 7 + p.base.y * 5) * 0.03, 0));
        p.o.rotation.z += dt * 0.6; p.o.position.z *= 1 - Math.min(1, dt * 3);
      });
      if (choques) choques.acomodar(d.mol === 'glucosa' ? 4 : 1); // las moléculas grandes necesitan más ajuste
      seguirCuerpos();
      // conductividad
      const enc = st.conduciendo && st.disuelto >= 1 && d.conduce ? Math.min(1, st.k * 2) : 0;
      if (enc !== st.enc) { st.enc = enc; foco.encender(enc); halo.visible = enc > 0; halo.material.opacity = 0.6 * enc; }
      // calentar
      if (st.calentando) {
        const antes = st.temp;
        st.temp = Math.min(d.tMax, st.temp + dt * 70);
        cambiarTexto(termo, `${Math.round(st.temp)} °C`, OPT);
        llama.vivir(st.t, 1); sonido.mantener('llama', 0.45);
        const c = cap.material.color; let sale = 0;
        if (d.cambio === 'carameliza' && st.temp > 146) { const f = Math.min(1, (st.temp - 146) / 40); c.set(d.color).lerp(new THREE.Color('#8A4B12'), f); const g = suave(f * 1.6); cap.scale.setScalar(Math.max(0.001, 0.85 * (1 - g))); cap.visible = g < 0.98; charco.visible = true; charco.scale.setScalar(0.35 + 0.45 * g); charco.material.color.copy(c); charco.material.opacity = 0.92; }
        if (d.cambio === 'evapora' && st.temp > 60) { const f = Math.min(1, (st.temp - 60) / 25); charco.scale.setScalar(0.8 * (1 - f * 0.9)); sale = f < 1 ? 1 : 0; }
        if (d.cambio === 'blanquea' && st.temp > 110) { const f = Math.min(1, (st.temp - 110) / 120); c.set(d.color).lerp(new THREE.Color('#F2F4F2'), f); sale = 0.7 * Math.sin(Math.PI * f); } // el agua de sus cristales se va como vapor
        vapor.vivir(st.t, sale);
        if (antes < d.tMax && st.temp >= d.tMax) { st.calentando = false; llama.vivir(0, 0); vapor.vivir(0, 0); anotar('cal', d.calor); }
      }
    },
    salir() { limpiarLupa(); des.forEach(x => x.dispose()); },
    caja: () => new THREE.Box3(new THREE.Vector3(-9.7, -3.2, -3), new THREE.Vector3(7.9, 5, 3)),
  };
  return escena;
}
