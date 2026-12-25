// Compuestos iónicos y covalentes en la práctica: disolver, probar si conducen la electricidad y calentar.
import * as THREE from 'three';
import { h, seccion, boton, aviso, controlesPantalla } from '../../ui.js';
import { GEO, matColor, cambiarTexto, ponerCilindro, spriteTexto, estiloSimbolo, alFrente } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd, liberarGrupo } from '../comun.js';
import { suave, miniMolecula, bolita, vidrio, conFondo, agua, texturaSuave, colorDe } from './util.js';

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
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const PRUEBAS = [['dis', 'Disuelve'], ['con', 'Conduce'], ['cal', 'Al calentar']];

export function escenaCompuestos(app, grupo) {
  const st = { sel: 'sal', arrastre: null, disuelto: 0, disolviendo: false, conduciendo: false, calentando: false, temp: 20, k: 0, res: {}, t: 0 };
  Object.keys(SUST).forEach(s => { st.res[s] = {}; });
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const geoCaja = new THREE.BoxGeometry(1, 1, 1); des.push(geoCaja);

  const mesa = new THREE.Mesh(new THREE.BoxGeometry(17, 0.35, 6), mat({ color: '#D9C2A0', roughness: 0.7 })); des.push(mesa.geometry); mesa.position.set(-1.2, -2.6, 0); raiz.add(mesa);
  const Y0 = -2.42;

  /* vaso con agua, electrodos y ampolleta */
  const VX = -5.2;
  const matVidrio = vidrio(); des.push(matVidrio);
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.25, 3, 40, 1, true), matVidrio); des.push(vaso.geometry); vaso.position.set(VX, Y0 + 1.5, 0); raiz.add(conFondo(vaso));
  const matAgua = agua('#CFE6F7', 0.3); des.push(matAgua);
  const liquido = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.22, 2.2, 40), matAgua); des.push(liquido.geometry); liquido.position.set(VX, Y0 + 1.12, 0); raiz.add(liquido);
  const muestraVaso = new THREE.Group(); raiz.add(muestraVaso);
  const etVaso = letrero('Vaso con agua', 0.45); etVaso.position.set(VX, Y0 - 0.55, 1.6); raiz.add(etVaso);
  const eqCon = new THREE.Group(); raiz.add(eqCon);
  const matEl = mat({ color: '#5B667A', metalness: 0.7, roughness: 0.3 });
  const electrodos = [-0.55, 0.55].map(dx => { const e = new THREE.Mesh(GEO.cil, matEl); e.scale.set(0.08, 2.6, 0.08); e.position.set(VX + dx, Y0 + 1.9, 0); eqCon.add(e); return e; });
  const bulbo = new THREE.Mesh(GEO.esfera, mat({ color: '#FFFBEA', transparent: true, opacity: 0.55, emissive: new THREE.Color('#FFD34D'), emissiveIntensity: 0, roughness: 0.1 })); bulbo.scale.setScalar(0.5); bulbo.position.set(VX, Y0 + 5.3, 0); eqCon.add(bulbo);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFD34D', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); des.push(halo.material); halo.scale.setScalar(3); halo.position.copy(bulbo.position); eqCon.add(halo);
  const pila = new THREE.Mesh(GEO.cil, mat({ color: '#1F7A3A' })); pila.scale.set(0.35, 1, 0.35); pila.rotation.z = Math.PI / 2; pila.position.set(VX + 2.0, Y0 + 4.4, 0); eqCon.add(pila);
  const matCable = matColor('#C8323C');
  [[[VX - 0.55, Y0 + 3.2], [VX - 0.55, Y0 + 4.4]], [[VX - 0.55, Y0 + 4.4], [VX - 0.3, Y0 + 4.9]], [[VX + 0.3, Y0 + 4.9], [VX + 0.55, Y0 + 4.4]], [[VX + 0.55, Y0 + 4.4], [VX + 1.5, Y0 + 4.4]], [[VX + 2.5, Y0 + 4.4], [VX + 2.9, Y0 + 4.4]], [[VX + 2.9, Y0 + 4.4], [VX + 2.9, Y0 + 3.4]], [[VX + 2.9, Y0 + 3.4], [VX + 0.55, Y0 + 3.4]]]
    .forEach(([a, b]) => { const c = new THREE.Mesh(GEO.cil, matCable); ponerCilindro(c, new THREE.Vector3(a[0], a[1], 0), new THREE.Vector3(b[0], b[1], 0), 0.04); eqCon.add(c); });
  // interruptor del circuito (se toca para cerrarlo)
  const inter = new THREE.Group(); inter.position.set(VX + 2.9, Y0 + 3.9, 0); eqCon.add(inter);
  const baseInt = new THREE.Mesh(geoCaja, mat({ color: '#2B3445', roughness: 0.5 })); baseInt.scale.set(0.5, 0.7, 0.5); inter.add(baseInt);
  const palanca = new THREE.Mesh(GEO.cil, mat({ color: '#E0571F', roughness: 0.4 })); palanca.scale.set(0.07, 0.6, 0.07); palanca.position.set(0, 0, 0.3); palanca.rotation.x = 0.7; inter.add(palanca);
  const etInt = letrero('Interruptor', 0.38); etInt.position.set(VX + 2.9, Y0 + 3.15, 0.5); eqCon.add(etInt);

  /* cápsula sobre el mechero */
  const CX = -0.6;
  const tripode = new THREE.Group(); raiz.add(tripode);
  const matT = mat({ color: '#3A3F4A', metalness: 0.6, roughness: 0.4 });
  [0, 1, 2].forEach(i => { const a = (i / 3) * Math.PI * 2; const p = new THREE.Mesh(GEO.cil, matT); ponerCilindro(p, new THREE.Vector3(CX + Math.cos(a) * 1.1, Y0, Math.sin(a) * 1.1), new THREE.Vector3(CX + Math.cos(a) * 0.9, Y0 + 2.2, Math.sin(a) * 0.9), 0.05); tripode.add(p); });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 40), matT); des.push(aro.geometry); aro.rotation.x = Math.PI / 2; aro.position.set(CX, Y0 + 2.2, 0); tripode.add(aro);
  const geoCap = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); des.push(geoCap);
  const capsula = new THREE.Mesh(geoCap, mat({ color: '#F2F0EA', roughness: 0.4, side: THREE.DoubleSide })); capsula.scale.set(1, 0.45, 1); capsula.position.set(CX, Y0 + 2.65, 0); raiz.add(capsula);
  const mechero = new THREE.Mesh(GEO.cil, mat({ color: '#5B667A', metalness: 0.6, roughness: 0.4 })); mechero.scale.set(0.25, 0.9, 0.25); mechero.position.set(CX, Y0 + 0.45, 0); raiz.add(mechero);
  const llama = new THREE.Mesh(GEO.cono, mat({ color: '#4C7DFF', emissive: new THREE.Color('#4C7DFF'), emissiveIntensity: 0.8, transparent: true, opacity: 0.8 })); llama.scale.set(0.22, 0.9, 0.22); llama.position.set(CX, Y0 + 1.4, 0); llama.visible = false; raiz.add(llama);
  const muestraCap = new THREE.Mesh(GEO.esfera, mat({ color: '#FFFFFF', roughness: 0.8 })); raiz.add(muestraCap);
  const termo = letrero('20 °C', 0.55); termo.position.set(CX + 0.3, Y0 + 3.6, 0.6); raiz.add(termo);
  const etCap = letrero('Cápsula sobre el mechero', 0.45); etCap.position.set(CX, Y0 - 0.55, 1.6); raiz.add(etCap);
  const vapor = []; for (let i = 0; i < 10; i++) { const v = new THREE.Mesh(GEO.esferaB, mat({ color: '#FFFFFF', transparent: true, opacity: 0.5 })); v.visible = false; raiz.add(v); vapor.push({ m: v, f: Math.random() }); }

  /* lupa: lo que pasa con las partículas */
  const LX = 5.2, LY = 1.6, LR = 2.6;
  // gira entera alrededor de su centro para mirar siempre a la cámara
  const grupoL = new THREE.Group(); grupoL.position.set(LX, LY, 0); raiz.add(grupoL);
  const fondoL = new THREE.Mesh(new THREE.CylinderGeometry(LR, LR, 0.14, 64), mat({ color: '#DCEBFA', roughness: 0.6 })); des.push(fondoL.geometry); fondoL.rotation.x = Math.PI / 2; fondoL.position.set(0, 0, -0.6); grupoL.add(fondoL);
  const bordeL = new THREE.Mesh(new THREE.TorusGeometry(LR, 0.12, 10, 80), mat({ color: '#2B3445', metalness: 0.5, roughness: 0.35 })); des.push(bordeL.geometry); bordeL.position.set(0, 0, -0.5); grupoL.add(bordeL);
  const etL = letrero('Así se ven sus partículas', 0.5); etL.position.set(LX, LY + LR + 0.6, 0); raiz.add(etL);
  const polos = [letrero('−', 0.6, { color: '#1E5BC6' }), letrero('+', 0.6, { color: '#C8323C' })]; polos[0].position.set(-LR + 0.4, 0, 0.2); polos[1].position.set(LR - 0.4, 0, 0.2); polos.forEach(p => { p.visible = false; grupoL.add(p); });
  let parts = [];
  const lupa = new THREE.Group(); lupa.position.set(-LX, -LY, 0); grupoL.add(lupa); // las partículas siguen usando las medidas de la mesa

  /* frascos con las sustancias (se tocan para elegir) */
  const geoFrasco = [[0.42, 1.1], [0.38, 0.6], [0.44, 0.16]].map(([r, alto]) => new THREE.CylinderGeometry(r, r, alto, 24)); des.push(...geoFrasco); // vidrio, contenido y tapa: iguales en los cuatro
  const frascos = Object.entries(SUST).map(([k, d], i) => {
    const g = new THREE.Group(); g.position.set(-1.0 + i * 1.25 + 2.4, Y0, 2.1); raiz.add(g);
    const vidrioF = new THREE.Mesh(geoFrasco[0], matVidrio); vidrioF.position.y = 0.55; g.add(conFondo(vidrioF));
    const cont = new THREE.Mesh(geoFrasco[1], mat({ color: d.solido ? d.color : '#CFE6F7', roughness: d.solido ? 0.9 : 0.1, transparent: !d.solido, opacity: d.solido ? 1 : 0.6 })); cont.position.y = 0.32; g.add(cont);
    const tapaF = new THREE.Mesh(geoFrasco[2], mat({ color: '#2B3445', roughness: 0.5 })); tapaF.position.y = 1.15; g.add(tapaF);
    const et = letrero(d.f, 0.42); et.position.set(0, 1.65, 0.2); g.add(et);
    [vidrioF, cont, tapaF].forEach(m => { m.userData.frasco = k; });
    return { k, g, mallas: [vidrioF, cont, tapaF] };
  });
  const pista = letrero('', 0.5, { color: '#1E5AA8', borde: '#9DB8E8' }); raiz.add(pista);
  function ponerPista() {
    pintarBotones();
    let t = '', p = null;
    if (st.disuelto < 1 && !st.disolviendo) { t = 'Arrastre o toque la muestra para echarla al agua'; p = new THREE.Vector3(VX, Y0 + 6.1, 0); }
    else if (!st.res[st.sel].con) { t = 'Toque el interruptor'; p = new THREE.Vector3(VX + 3.6, Y0 + 5.0, 0); }
    else if (!st.res[st.sel].cal && !st.calentando) { t = 'Toque el mechero para calentar'; p = new THREE.Vector3(CX, Y0 + 4.8, 0); }
    else if (!PRUEBAS.every(([q]) => st.res[st.sel][q])) t = '';
    else { t = 'Toque otro frasco para probar otra sustancia'; p = new THREE.Vector3(3.3, Y0 - 0.85, 2.6); }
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
    notaEl.append(h('div', { class: 'resultado' }, h('p', { html: `<b>${d.n}</b>: ${txt}` })));
    ponerPista();
    if (PRUEBAS.every(([q]) => st.res[st.sel][q])) aviso(`Con las tres pruebas: ${d.n.charAt(0).toLowerCase() + d.n.slice(1)} es un compuesto ${d.enlace}.`, 'ok', 4500, { explica: true });
  }

  function limpiarLupa() {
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
        const o = s === 'so4' ? miniMolecula('so4', 0.32) : bolita(s, r);
        // la carga va pegada a la cara del ion que se ve (como los símbolos de los átomos): no choca con las de sus vecinos
        const grande = s === 'so4', sg = alFrente(spriteTexto(q, grande ? 0.42 : q.length > 1 ? 1.15 : 1.35, estiloSimbolo(colorDe(grande ? 'S' : s))), grande ? 0.6 : 1.06);
        sg.userData.minPx = 13; o.add(sg);
        const base = new THREE.Vector3(LX - 1.0 + (i % 4) * 0.68, LY - 1.0 + Math.floor(i / 4) * 0.68, 0);
        o.position.copy(base); lupa.add(o);
        parts.push({ o, base, libre: base.clone().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), 0)), v: new THREE.Vector2(rnd(-1, 1), rnd(-1, 1)), q: q.includes('+') ? 1 : -1 });
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const o = miniMolecula(d.mol, d.mol === 'glucosa' ? 0.26 : 0.34);
        const base = d.solido ? new THREE.Vector3(LX - 0.75 + (i % 3) * 0.75, LY - 0.5 + Math.floor(i / 3) * 0.95, 0) : new THREE.Vector3(LX + rnd(-1.6, 1.6), LY + rnd(-1.6, 1.6), 0);
        o.position.copy(base); o.rotation.set(rnd(0, 3), rnd(0, 3), 0); lupa.add(o);
        parts.push({ o, base, v: new THREE.Vector2(rnd(-1, 1), rnd(-1, 1)), q: 0 });
      }
    }
    // la muestra entera en el vaso (antes de disolver)
    const mv = d.solido ? new THREE.Mesh(geoCaja, mat({ color: d.color, roughness: 0.6 })) : new THREE.Mesh(GEO.esfera, mat({ color: d.color, transparent: true, opacity: 0.6 }));
    mv.scale.set(0.9, d.solido ? 0.45 : 0.4, 0.9); mv.position.set(VX, Y0 + 3.6, 0); muestraVaso.add(mv); st.mv = mv;
  }

  function elegir(k) {
    st.sel = k; st.disuelto = 0; st.disolviendo = false; st.conduciendo = false; st.calentando = false; st.temp = 20; st.k = 0;
    const d = SUST[k];
    matAgua.color.set('#CFE6F7'); matAgua.opacity = 0.3; polos.forEach(p => { p.visible = false; }); llama.visible = false;
    muestraCap.material.color.set(d.color); muestraCap.material.transparent = !d.solido; muestraCap.material.opacity = d.solido ? 1 : 0.6;
    muestraCap.scale.set(0.6, d.solido ? 0.22 : 0.08, 0.6); muestraCap.position.set(CX, Y0 + 2.42, 0); muestraCap.visible = true;
    vapor.forEach(v => { v.m.visible = false; });
    cambiarTexto(termo, '20 °C', OPT);
    armarLupa(); notaEl.innerHTML = '';
    frascos.forEach(f => { f.g.position.y = Y0 + (f.k === k ? 0.25 : 0); });
    palanca.rotation.x = 0.7; ponerPista();
  }
  function disolver() {
    if (st.disuelto >= 1 || st.disolviendo) return;
    st.disolviendo = true; st.k = 0; st.y0 = st.mv ? st.mv.position.y : Y0 + 3.6; st.x0 = st.mv ? st.mv.position.x : VX; ponerPista();
  }
  function conducir() {
    if (st.conduciendo) { st.conduciendo = false; palanca.rotation.x = 0.7; polos.forEach(p => { p.visible = false; }); pintarBotones(); return; }
    st.conduciendo = true; st.k = 0; palanca.rotation.x = -0.2; pintarBotones();
    const d = SUST[st.sel];
    if (st.disuelto < 1) aviso('Primero se prueba el agua sola: casi no conduce. Disuelva la sustancia y vuelva a probar.', 'info', 4000);
    else {
      polos.forEach(p => { p.visible = !!d.iones; });
      anotar('con', d.conduce ? 'la ampolleta se enciende: sus <b>iones</b>, con carga, se mueven hacia los electrodos.' : 'la ampolleta no enciende: sus <b>moléculas</b> no tienen carga.');
    }
  }
  function calentar() { if (st.calentando) return; st.calentando = true; st.k = 0; st.temp = 20; llama.visible = true; muestraCap.visible = true; ponerPista(); }

  elegir('sal'); pintarTabla();
  encuadrar(app, [-9.7, -3.2, -3], [7.9, 5, 3], [0, 0.22, 1]);

  const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const _p = new THREE.Vector3();
  const objetivo = (ray) => {
    const mallas = [...frascos.flatMap(f => f.mallas), baseInt, palanca, mechero, capsula, muestraCap];
    if (st.mv && st.mv.visible) mallas.push(st.mv);
    const hit = ray.intersectObjects(mallas, false)[0];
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
      if (!o || o !== st.mv || st.disolviendo || !ray.ray.intersectPlane(PLANO, _p)) return false;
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
      if (!o) return;
      if (o.userData.frasco) elegir(o.userData.frasco);
      else if (o === baseInt || o === palanca) conducir();
      else if (o === mechero || o === capsula || o === muestraCap) calentar();
      else if (o === st.mv) disolver();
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
          mv.position.y = st.y0 + (Y0 + 1.2 - st.y0) * suave(cae); mv.position.x = st.x0 + (VX - st.x0) * suave(cae);
          if (cae >= 1) { st.disuelto = Math.min(1, st.disuelto + dt / 2.2); mv.scale.multiplyScalar(1 - dt * 1.2); }
        }
        if (d.aguaColor) { matAgua.color.set('#CFE6F7').lerp(new THREE.Color(d.aguaColor), st.disuelto); matAgua.opacity = 0.3 + 0.35 * st.disuelto; }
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
          if (rel.length() > LR - 0.45) { rel.setLength(LR - 0.45); p.v.multiplyScalar(-0.6); }
          const fin = rel.add(new THREE.Vector3(LX, LY, 0));
          pos.lerp(fin, Math.min(1, libre));
          if (st.conduciendo && libre >= 1 && p.q && Math.abs(pos.x - LX) > LR - 0.8) { pos.x = LX - Math.sign(pos.x - LX) * (LR - 0.9); }
        } else if (!d.solido) {
          p.o.position.x += Math.sin(t * 1.3 + p.base.y * 3) * dt * 0.3; p.o.position.y += Math.cos(t * 1.1 + p.base.x * 3) * dt * 0.3;
        } else p.o.position.copy(p.base).add(new THREE.Vector3(Math.sin(t * 6 + p.base.x * 5) * 0.03, Math.cos(t * 7 + p.base.y * 5) * 0.03, 0));
        p.o.rotation.z += dt * 0.6;
      });
      // conductividad
      const enc = st.conduciendo && st.disuelto >= 1 && d.conduce ? Math.min(1, st.k * 2) : 0;
      bulbo.material.emissiveIntensity = 2.2 * enc; halo.material.opacity = 0.85 * enc;
      // calentar
      if (st.calentando) {
        const antes = st.temp;
        st.temp = Math.min(d.tMax, st.temp + dt * 70);
        cambiarTexto(termo, `${Math.round(st.temp)} °C`, OPT);
        llama.scale.y = 0.9 * (1 + 0.1 * Math.sin(t * 14));
        const c = muestraCap.material.color;
        if (d.cambio === 'carameliza' && st.temp > 146) { const f = Math.min(1, (st.temp - 146) / 40); c.set(d.color).lerp(new THREE.Color('#8A4B12'), f); muestraCap.scale.set(0.6 + f * 0.1, 0.22 - f * 0.12, 0.6 + f * 0.1); }
        if (d.cambio === 'evapora' && st.temp > 60) { const f = Math.min(1, (st.temp - 60) / 25); muestraCap.scale.set(0.6 * (1 - f * 0.9), 0.08 * (1 - f * 0.9), 0.6 * (1 - f * 0.9)); vapor.forEach((v, i) => { v.m.visible = f < 1; v.f = (v.f + dt * 0.5) % 1; v.m.position.set(CX + Math.sin(i * 2 + t) * 0.4, Y0 + 2.6 + v.f * 2, Math.cos(i * 2) * 0.3); v.m.scale.setScalar(0.15 + v.f * 0.25); v.m.material.opacity = 0.5 * (1 - v.f); }); }
        if (d.cambio === 'blanquea' && st.temp > 110) { const f = Math.min(1, (st.temp - 110) / 120); c.set(d.color).lerp(new THREE.Color('#F2F4F2'), f); }
        if (antes < d.tMax && st.temp >= d.tMax) { st.calentando = false; llama.visible = false; vapor.forEach(v => { v.m.visible = false; }); anotar('cal', d.calor); }
      }
    },
    salir() { limpiarLupa(); des.forEach(x => x.dispose()); },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
