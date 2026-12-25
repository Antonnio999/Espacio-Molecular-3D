// Litio: del salar de Atacama a la batería.
// 1) Piscinas de evaporación (se recorre con un deslizador de meses), 2) planta química, 3) batería de ion litio.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso, controlesPantalla, sepDock } from '../../ui.js';
import { GEO, matColor, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, encuadrarVisible, cajaVisible, decorado, rnd } from '../comun.js';
import { suave, miniMolecula, bolita, vidrio, conFondo, agua, texturaSuave } from './util.js';

const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const CONC = [0.2, 0.6, 1.5, 3.0, 4.5, 6.0]; // % de litio al comenzar cada etapa (y al final)
const COL_CONC = [[0.2, '#3F9BE0'], [1.0, '#3FB7C9'], [2.5, '#5CC79A'], [4.0, '#A9D35E'], [6.0, '#E3C93F']];
const PRODUCCION = [['Australia', 61000], ['Chile', 39000], ['China', 19000], ['Argentina', 6200], ['Brasil', 2200]];
// Gráfico de barras de la producción mundial de litio: eje en toneladas (marcas cada 20 000) y la unidad escrita.
const TOPE_PROD = 70000, MARCAS_PROD = [0, 20000, 40000, 60000];
export function graficoProduccionLitio() {
  const miles = (v) => v.toLocaleString('es-CL');
  return h('div', { class: 'barras-mini', role: 'img', 'aria-label': 'Producción de litio por país en toneladas, 2022: ' + PRODUCCION.map(([p, v]) => `${p} ${miles(v)}`).join(', ') },
    ...PRODUCCION.map(([p, v]) => h('div', { class: 'bm-fila' }, h('span', { class: 'bm-n' }, p), h('span', { class: 'bm-pista' }, h('span', { class: 'bm-b', style: { width: `${(100 * v / TOPE_PROD).toFixed(1)}%`, background: p === 'Chile' ? 'var(--vivo)' : 'var(--suave)' } })), h('b', { class: 'bm-v' }, miles(v)))),
    h('div', { class: 'bm-fila bm-eje', 'aria-hidden': 'true' }, h('span'), h('span', { class: 'bm-pista' }, ...MARCAS_PROD.map((m) => h('i', { style: { left: `${(100 * m / TOPE_PROD).toFixed(1)}%` } }, miles(m)))), h('span')),
    h('small', { class: 'bm-unidad' }, 'Eje: toneladas de litio por año'));
}
const MESES = 18;
const CAJA_SALAR = [[-15.5, -1.5, -9], [14.5, 6, 6.5]]; // lo que se encuadra: siempre lo mismo, haya lo que haya en el fondo
const num = (x, d = 1) => x.toFixed(d).replace('.', ',');

function colorConc(c, out) {
  for (let i = 1; i < COL_CONC.length; i++) {
    if (c <= COL_CONC[i][0] || i === COL_CONC.length - 1) {
      const [c0, a] = COL_CONC[i - 1], [c1, b] = COL_CONC[i];
      return out.set(a).lerp(new THREE.Color(b), THREE.MathUtils.clamp((c - c0) / (c1 - c0), 0, 1));
    }
  }
  return out;
}

export function escenaLitio(app, grupo) {
  const amb = app.ambiente; amb.usar();
  let gotasAntes = null;
  const st = { paso: 'salar', t: 0, mes: 0, play: false, mezcla: 0, mezclando: false, carga: 0.15, dir: 0, pausa: false, vel: 1 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const geoCaja = new THREE.BoxGeometry(1, 1, 1); des.push(geoCaja);
  const caja = (m, sx, sy, sz, x, y, z, padre) => { const b = new THREE.Mesh(geoCaja, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); (padre || raiz).add(b); return b; };

  /* ===================== 1. salar y piscinas ===================== */
  const gS = new THREE.Group(); raiz.add(gS);
  const matSuelo = mat({ color: '#E2D4B6', roughness: 1 });
  caja(matSuelo, 32, 0.6, 16.6, -0.5, -0.9, -2, gS);
  const matCerro = mat({ color: '#9C7B63', roughness: 1, flatShading: true }), matNieve = mat({ color: '#FFFFFF', roughness: 0.8 });
  const fondo = new THREE.Group(); gS.add(fondo); // cerros y Sol
  [[-12, 3.6, 3], [-4.6, 3.2, 2.4], [4, 4.6, 4], [11.6, 3.4, 2.8]].forEach(([x, r, alto]) => {
    const c = new THREE.Mesh(GEO.cono, matCerro); c.scale.set(r, alto, r * 0.5); c.position.set(x, -0.6 + alto / 2, -8); fondo.add(c);
    const n = new THREE.Mesh(GEO.cono, matNieve); n.scale.set(r * 0.2, alto * 0.2, r * 0.1); n.position.set(x, -0.6 + alto * 0.9, -8); fondo.add(n);
  });
  const sol = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFC93A', transparent: true, depthWrite: false })); des.push(sol.material);
  sol.scale.setScalar(3.4); sol.position.set(11.4, 5, -8.4); fondo.add(sol);
  const nucleoSol = new THREE.Mesh(GEO.esfera, mat({ color: '#FFD84D', emissive: new THREE.Color('#FFB800'), emissiveIntensity: 0.6 })); nucleoSol.scale.setScalar(0.9); nucleoSol.position.copy(sol.position); fondo.add(nucleoSol);
  decorado(fondo);
  // piscinas
  const matBorde = mat({ color: '#D6C9AE', roughness: 1 });
  const PX = (i) => -8.8 + i * 4.5, PW = 3.6, PD = 3.4, FONDO = -0.6, ALTO = 1.0;
  const piscinas = [0, 1, 2, 3, 4].map(i => {
    const x = PX(i);
    caja(matBorde, PW + 0.6, 0.5, 0.3, x, -0.35, PD / 2 + 0.15, gS); caja(matBorde, PW + 0.6, 0.5, 0.3, x, -0.35, -PD / 2 - 0.15, gS);
    caja(matBorde, 0.3, 0.5, PD, x - PW / 2 - 0.15, -0.35, 0, gS); caja(matBorde, 0.3, 0.5, PD, x + PW / 2 + 0.15, -0.35, 0, gS);
    caja(mat({ color: '#CDBF9F', roughness: 1 }), PW, 0.05, PD, x, FONDO, 0, gS);
    const aguaM = caja(mat({ color: '#3F9BE0', roughness: 0.12, transparent: true, opacity: 0.88 }), PW, 1, PD, x, 0, 0, gS);
    const sal = caja(mat({ color: '#FFFFFF', roughness: 0.7, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.08 }), PW - 0.05, 1, PD - 0.05, x, 0, 0, gS);
    const cristales = new THREE.Group(); gS.add(cristales);
    for (let j = 0; j < 16; j++) { const c = new THREE.Mesh(geoCaja, sal.material); c.scale.setScalar(rnd(0.15, 0.32)); c.position.set(x + rnd(-1.5, 1.5), FONDO + 0.1, rnd(-1.4, 1.4)); c.rotation.y = rnd(0, 3); cristales.add(c); }
    const et = letrero(`Piscina ${i + 1}`, 0.6); et.position.set(x, 0.1, PD / 2 + 1.0); gS.add(et);
    return { x, aguaM, sal, cristales, et };
  });
  // canales entre piscinas y bombeo
  for (let i = 0; i < 4; i++) caja(matBorde, 1.0, 0.2, 0.5, PX(i) + PW / 2 + 0.6, -0.05, 0, gS);
  const matTubo = mat({ color: '#2B3445', metalness: 0.4, roughness: 0.4 });
  const pozo = new THREE.Group(); pozo.position.set(-13.4, -0.6, 0); gS.add(pozo);
  caja(matTubo, 1.2, 0.5, 1.2, 0, 0.25, 0, pozo);
  const torre = new THREE.Mesh(GEO.cil, matTubo); torre.scale.set(0.18, 2.4, 0.18); torre.position.y = 1.4; pozo.add(torre);
  const balancin = caja(mat({ color: '#E0571F', roughness: 0.5 }), 3.0, 0.25, 0.3, 0, 2.6, 0, pozo);
  const tuboP = new THREE.Mesh(GEO.cil, matTubo); ponerCilindro(tuboP, new THREE.Vector3(-12.8, 0.1, 0), new THREE.Vector3(PX(0) - PW / 2 - 0.3, 0.1, 0), 0.12); gS.add(tuboP);
  const etPozo = letrero('Se bombea salmuera', 0.62); etPozo.position.set(-13.4, 3.8, 0); gS.add(etPozo);
  // camión que lleva la salmuera concentrada a la planta
  const CAMION_X = PX(4) - 1.9, VIAJE = 5; // termina dentro del cuadro, con su letrero
  const camion = new THREE.Group(); camion.position.set(CAMION_X, -0.6, 4.8); gS.add(camion);
  caja(mat({ color: '#2B6FE0', roughness: 0.4 }), 1.3, 1.1, 1.3, 1.6, 0.85, 0, camion);
  const tanque = new THREE.Mesh(GEO.cil, mat({ color: '#D5DBE5', metalness: 0.6, roughness: 0.3 })); tanque.scale.set(0.65, 2.6, 0.65); tanque.rotation.z = Math.PI / 2; tanque.position.set(-0.4, 0.95, 0); camion.add(tanque);
  [-1.2, 0.2, 1.6].forEach(x => [-0.6, 0.6].forEach(z => { const r = new THREE.Mesh(GEO.cil, matTubo); r.scale.set(0.32, 0.2, 0.32); r.rotation.x = Math.PI / 2; r.position.set(x, 0.32, z); camion.add(r); }));
  const etCamion = letrero('', 0.62); gS.add(etCamion);
  // flujo de salmuera y vapor
  const geoGota = new THREE.SphereGeometry(1, 8, 6); des.push(geoGota);
  const flujo = new THREE.InstancedMesh(geoGota, mat({ color: '#3F9BE0', roughness: 0.2 }), 40); flujo.count = 0; gS.add(flujo);
  const vapor = [];
  for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#C3D1E2', transparent: true, opacity: 0, depthWrite: false })); des.push(s.material); s.userData = { f: Math.random(), x: rnd(-1.4, 1.4), z: rnd(-1.2, 1.2) }; gS.add(s); vapor.push(s); }
  const etMes = letrero('Mes 0', 1.05); etMes.position.set(PX(2), 5.2, -0.6); gS.add(etMes);
  const etConc = letrero('', 0.85, { color: '#1E5AA8', borde: '#9DB8E8' }); gS.add(etConc);
  const etSal = letrero('Queda sal común (NaCl)', 0.6, { color: '#5B667A' }); etSal.visible = false; gS.add(etSal);

  /* ===================== 2. planta química ===================== */
  const gP = new THREE.Group(); gP.visible = false; raiz.add(gP);
  const matVid = vidrio(); des.push(matVid);
  const matAgua = agua('#9FD2F0', 0.35); des.push(matAgua);
  const reactor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 48, 1, true), matVid); des.push(reactor.geometry); reactor.position.set(0, 0.5, 0); gP.add(conFondo(reactor));
  const tapa = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.1, 8, 64), mat({ color: '#8A93A3', metalness: 0.6, roughness: 0.3 })); des.push(tapa.geometry); tapa.rotation.x = Math.PI / 2; tapa.position.y = 3; gP.add(tapa);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 4, 48), matAgua); des.push(liq.geometry); gP.add(liq);
  const fondoR = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.1, 48), mat({ color: '#D5DBE5' })); des.push(fondoR.geometry); fondoR.position.y = -2.05; gP.add(fondoR);
  const precip = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 1, 48), mat({ color: '#FFFFFF', roughness: 0.9 })); des.push(precip.geometry); precip.position.y = -1.95; precip.scale.y = 0.001; gP.add(precip);
  const eje = new THREE.Mesh(GEO.cil, matTubo); eje.scale.set(0.08, 5, 0.08); eje.position.y = 1.2; gP.add(eje);
  const paleta = caja(mat({ color: '#8A93A3', metalness: 0.6, roughness: 0.3 }), 2.4, 0.5, 0.08, 0, -1.2, 0, gP);
  const motor = caja(matTubo, 1.0, 0.8, 1.0, 0, 3.9, 0, gP);
  // estanques de entrada
  const tanqueA = new THREE.Mesh(GEO.cil, mat({ color: '#E3C93F', roughness: 0.4, transparent: true, opacity: 0.9 })); tanqueA.scale.set(1.0, 2.2, 1.0); tanqueA.position.set(-6, 3.4, 0); gP.add(tanqueA);
  const tanqueB = new THREE.Mesh(GEO.cil, mat({ color: '#F2F4F7', roughness: 0.4 })); tanqueB.scale.set(1.0, 2.2, 1.0); tanqueB.position.set(6, 3.4, 0); gP.add(tanqueB);
  [[-6, -2.6], [6, 2.6]].forEach(([x0, x1]) => { const t = new THREE.Mesh(GEO.cil, matTubo); ponerCilindro(t, new THREE.Vector3(x0, 2.3, 0), new THREE.Vector3(x1, 3.2, 0), 0.1); gP.add(t); });
  const etA = letrero('Salmuera con LiCl', 0.5); etA.position.set(-6, 5.2, 0); gP.add(etA);
  const etB = letrero('Carbonato de sodio', 0.5); etB.position.set(6, 5.2, 0); gP.add(etB);
  const ionesP = [];
  const ion = (s, q, x, y) => {
    const o = s === 'co3' ? miniMolecula('co3', 0.42) : bolita(s, s === 'Li' ? 0.26 : s === 'Na' ? 0.3 : 0.4);
    const sg = letrero(({ Li: 'Li⁺', Na: 'Na⁺', Cl: 'Cl⁻', co3: 'CO₃²⁻' })[s], 0.34, { color: q > 0 ? '#C8323C' : '#1E5BC6', padding: 8 }); o.add(sg); sg.position.set(0, 0, 0.7 / o.scale.x); sg.scale.divideScalar(o.scale.x);
    o.position.set(x, y, rnd(-1, 1)); gP.add(o);
    const p = { o, s, v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)) }; ionesP.push(p); return p;
  };
  for (let i = 0; i < 8; i++) { ion('Li', 1, rnd(-2.5, -0.3), rnd(-1.5, 1.5)); ion('Cl', -1, rnd(-2.5, -0.3), rnd(-1.5, 1.5)); }
  for (let i = 0; i < 4; i++) ion('co3', -2, rnd(0.3, 2.5), rnd(-1.5, 1.5));
  for (let i = 0; i < 8; i++) ion('Na', 1, rnd(0.3, 2.5), rnd(-1.5, 1.5));
  const eqP = letrero('2 LiCl + Na₂CO₃ → Li₂CO₃ (sólido) + 2 NaCl', 0.6); eqP.position.set(0, 6.0, 0); gP.add(eqP);
  const saco = new THREE.Group(); saco.position.set(4.6, -1.6, 2.4); saco.visible = false; gP.add(saco);
  const sacoM = new THREE.Mesh(GEO.esfera, mat({ color: '#F5F1E6', roughness: 0.95 })); sacoM.scale.set(0.9, 1.1, 0.7); saco.add(sacoM);
  const etSaco = letrero('Li₂CO₃: polvo blanco', 0.46); etSaco.position.y = 1.6; saco.add(etSaco);

  /* ===================== 3. batería y celular ===================== */
  const gB = new THREE.Group(); gB.visible = false; raiz.add(gB);
  const carcasa = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 2.4), mat({ color: '#CFE3F5', transparent: true, opacity: 0.22, depthWrite: false })); des.push(carcasa.geometry); gB.add(carcasa);
  const marco = new THREE.LineSegments(new THREE.EdgesGeometry(carcasa.geometry), new THREE.LineBasicMaterial({ color: '#7A8AA6' })); des.push(marco.geometry, marco.material); gB.add(marco);
  const matGraf = mat({ color: '#3E4146', roughness: 0.6 }), matOx = mat({ color: '#5A6FA8', roughness: 0.5, metalness: 0.2 }), matO = matColor('#E5484D');
  const capasA = [], capasC = [];
  for (let i = 0; i < 6; i++) {
    capasA.push(caja(matGraf, 2.2, 0.1, 2, -3.3, -2 + i * 0.8, 0, gB));
    capasC.push(caja(matOx, 2.2, 0.12, 2, 3.3, -2 + i * 0.8, 0, gB));
    for (let j = 0; j < 5; j++) { const o = new THREE.Mesh(GEO.esferaB, matO); o.scale.setScalar(0.09); o.position.set(2.5 + j * 0.4, -1.92 + i * 0.8, 0.9); gB.add(o); }
  }
  const sep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.6, 2.3), mat({ color: '#FFFFFF', transparent: true, opacity: 0.6 })); des.push(sep.geometry); gB.add(sep);
  const etSep = letrero('Separador', 0.38, { color: '#5B667A' }); etSep.position.set(0, -2.9, 1.3); gB.add(etSep);
  const etA2 = letrero('Grafito (−)', 0.5); etA2.position.set(-3.3, -3.1, 1.3); gB.add(etA2);
  const etC2 = letrero('Óxido metálico (+)', 0.5); etC2.position.set(3.3, -3.1, 1.3); gB.add(etC2);
  [-3.3, 3.3].forEach(x => { const t = new THREE.Mesh(GEO.cil, mat({ color: '#9AA3B2', metalness: 0.8, roughness: 0.3 })); t.scale.set(0.25, 0.6, 0.25); t.position.set(x, 2.8, 0); gB.add(t); });
  const matCable = matColor('#C8323C');
  const camino = [new THREE.Vector3(-3.3, 3.1, 0), new THREE.Vector3(-3.3, 4.6, 0), new THREE.Vector3(-1.1, 4.6, 0), new THREE.Vector3(1.1, 4.6, 0), new THREE.Vector3(3.3, 4.6, 0), new THREE.Vector3(3.3, 3.1, 0)];
  for (let i = 0; i < camino.length - 1; i++) { if (i === 2) continue; const c = new THREE.Mesh(GEO.cil, matCable); ponerCilindro(c, camino[i], camino[i + 1], 0.05); gB.add(c); }
  // celular con pantalla que muestra la carga
  const cel = new THREE.Group(); cel.position.set(0, 5.2, 0); gB.add(cel);
  const cuerpoCel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.2), mat({ color: '#17202E', roughness: 0.3, metalness: 0.4 })); des.push(cuerpoCel.geometry); cel.add(cuerpoCel);
  const cvP = document.createElement('canvas'); cvP.width = 256; cvP.height = 480;
  const texP = new THREE.CanvasTexture(cvP); texP.colorSpace = THREE.SRGBColorSpace; des.push(texP);
  const pantalla = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.7, 0.02), new THREE.MeshBasicMaterial({ map: texP })); des.push(pantalla.geometry, pantalla.material); pantalla.position.z = 0.11; cel.add(pantalla);
  function dibujarPantalla() {
    const g = cvP.getContext('2d');
    const on = st.dir < 0 || st.carga > 0.02;
    g.fillStyle = st.dir < 0 ? '#2B6FE0' : '#0E1522'; g.fillRect(0, 0, 256, 480);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 10; g.strokeRect(70, 150, 116, 210); g.fillStyle = '#FFFFFF'; g.fillRect(105, 132, 46, 18);
    const c = st.carga, col = c > 0.5 ? '#4CC488' : c > 0.2 ? '#F2C94C' : '#FF6B73';
    g.fillStyle = col; const hgt = 190 * c; g.fillRect(80, 350 - hgt, 96, hgt);
    g.fillStyle = '#FFFFFF'; g.font = '900 54px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(`${Math.round(c * 100)} %`, 128, 430);
    if (st.dir > 0) { g.font = '900 64px Nunito, sans-serif'; g.fillText('⚡', 128, 100); } else if (st.dir < 0) { g.font = '800 34px Nunito, sans-serif'; g.fillText('en uso', 128, 95); }
    texP.needsUpdate = true;
    return on;
  }
  const cargador = new THREE.Group(); cargador.position.set(0, 4.6, 0); gB.add(cargador);
  caja(mat({ color: '#F4F6F9', roughness: 0.4 }), 1.4, 0.7, 0.7, 0, 0, 0, cargador);
  const etCargador = letrero('Cargador', 0.4); etCargador.position.set(0, 0.75, 0.4); cargador.add(etCargador);
  const etNivel = letrero('Carga: 15 %', 0.6); etNivel.position.set(6.8, 1.5, 0); gB.add(etNivel);
  const litios = [];
  for (let i = 0; i < 15; i++) {
    const m = bolita('Li', 0.22); gB.add(m);
    const capa = i % 5, col = Math.floor(i / 5);
    litios.push({ m, a: new THREE.Vector3(-4.0 + col * 0.7, -1.6 + capa * 0.8, rnd(-0.5, 0.5)), c: new THREE.Vector3(2.6 + col * 0.7, -1.6 + capa * 0.8, rnd(-0.5, 0.5)), d: i / 15 });
  }
  const elecB = new THREE.InstancedMesh(geoGota, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.8 }), 16); elecB.count = 0; gB.add(elecB);
  const largo = []; let acum = 0; camino.forEach((p, i) => { if (i) acum += p.distanceTo(camino[i - 1]); largo.push(acum); });
  const enCamino = (u) => { const d = u * acum; let i = 1; while (i < camino.length - 1 && largo[i] < d) i++; return camino[i - 1].clone().lerp(camino[i], (d - largo[i - 1]) / ((largo[i] - largo[i - 1]) || 1)); };

  /* ===================== panel y controles ===================== */
  const cuerpo = h('div');
  const seg = segmentado([['salar', '1 · Salar'], ['planta', '2 · Planta'], ['bateria', '3 · Batería']], st.paso, (v) => poner(v));
  app.panel.append(
    texto('El <b>litio</b> (grupo 1) es el metal menos denso: flota en el agua. En 1969 se descubrió en el <b>salar de Atacama</b>, que hoy aporta cerca del 29 % de la producción mundial.'),
    cuerpo,
  );
  // controles en pantalla
  const deslizador = h('input', { type: 'range', min: '0', max: String(MESES), step: '0.1', value: '0', 'aria-label': 'Mes', style: { width: '180px', accentColor: 'var(--vivo)' } });
  deslizador.addEventListener('input', () => { st.mes = +deslizador.value; st.play = false; });
  const etDes = h('span', { class: 'dk-v' }, 'Mes 0');
  // reproducir / pausa y velocidad, para los tres pasos
  const andando = () => (st.paso === 'salar' ? st.play : st.paso === 'planta' ? st.mezclando && !st.pausa : st.dir !== 0 && !st.pausa);
  const btnPlay = boton('▶ Reproducir', () => {
    if (st.paso === 'salar') { if (st.mes >= MESES) st.mes = 0; st.play = !st.play; }
    else if (st.paso === 'planta') {
      if (st.mezclando) st.pausa = !st.pausa;
      else { if (st.mezcla > 0) reiniciarPlanta(); st.mezclando = true; st.pausa = false; }
    } else if (st.dir) st.pausa = !st.pausa;
    else { st.dir = st.carga < 0.99 ? 1 : -1; st.pausa = false; }
  }, 'primario rp-lit', 'Reproducir o pausar');
  const VELOCIDADES = [0.5, 1, 2];
  const btnVel = boton('1×', () => { st.vel = VELOCIDADES[(VELOCIDADES.indexOf(st.vel) + 1) % 3]; btnVel.textContent = `${String(st.vel).replace('.', ',')}×`; }, 'rp-vel', 'Velocidad de la animación');
  const ctrlSalar = h('span', { style: { display: 'contents' } }, deslizador, etDes);
  const ctrlPlanta = h('span', { style: { display: 'contents' } }, boton('Mezclar', () => { st.pausa = false; if (!st.mezclando && st.mezcla === 0) st.mezclando = true; }), boton('Repetir', () => reiniciarPlanta()));
  const ctrlBat = h('span', { style: { display: 'contents' } }, boton('⚡ Cargar', () => { st.dir = 1; st.pausa = false; }), boton('Usar el celular', () => { st.pausa = false; if (st.carga <= 0.01) aviso('La batería está descargada: cárguela primero.', 'info'); else st.dir = -1; }), boton('Detener', () => { st.dir = 0; }));
  controlesPantalla(app, seg, sepDock(), btnPlay, btnVel, ctrlSalar, ctrlPlanta, ctrlBat);

  function ponerCuerpo() {
    cuerpo.innerHTML = '';
    ctrlSalar.hidden = st.paso !== 'salar'; ctrlPlanta.hidden = st.paso !== 'planta'; ctrlBat.hidden = st.paso !== 'bateria';
    if (st.paso === 'salar') cuerpo.append(
      texto('Bajo el salar hay <b>salmuera</b>: agua con sales disueltas. En las piscinas, el sol evapora el agua; primero cristaliza la sal común y el litio se va concentrando, de 0,2 % a cerca de 6 %.'),
      seccion('Producción de litio 2022', graficoProduccionLitio()),
      seccion('Impactos', lista([
        'Se evapora mucha agua en uno de los lugares más secos del mundo; se ha visto más calor en el suelo y menos vegetación en la cuenca.',
        'En la U. de Chile, el Dr. Humberto Estay propuso un método con <b>membranas</b> que obtiene el litio y recupera el agua.',
      ])));
    else if (st.paso === 'planta') cuerpo.append(
      texto('Al agregar <b>carbonato de sodio</b> a la salmuera, los iones de litio se unen a los iones carbonato y forman <b>carbonato de litio</b>, un polvo blanco que no se disuelve. El sodio y el cloro quedan en el agua como sal común.'));
    else cuerpo.append(
      texto('Al <b>cargar</b>, los iones Li⁺ pasan al grafito. Al <b>usar</b> el celular, vuelven al óxido metálico y los electrones recorren el circuito: esa corriente lo hace funcionar.'),
      texto('El litio sirve porque es muy liviano y entrega fácilmente su único electrón de valencia.', 'suave'));
  }
  function reiniciarPlanta() {
    st.mezcla = 0; st.mezclando = false; st.pausa = false; precip.scale.y = 0.001; saco.visible = false;
    ionesP.forEach(p => { p.par = null; p.caido = false; p.tomado = false; const izq = p.s === 'Li' || p.s === 'Cl'; p.o.position.set(izq ? rnd(-2.5, -0.3) : rnd(0.3, 2.5), rnd(-1.5, 1.5), rnd(-1, 1)); p.o.visible = true; });
  }
  function poner(p) {
    st.paso = p; st.pausa = false; st.play = false; seg.poner(p);
    gS.visible = p === 'salar'; gP.visible = p === 'planta'; gB.visible = p === 'bateria';
    ponerCuerpo();
    // en un celular vertical las piscinas se miran en diagonal: su largo corre hacia el fondo y todo se ve más grande
    if (p === 'salar') encuadrar(app, ...CAJA_SALAR, [0, 0.75, 1], 1.05, [1, 0.8, 0.55]);
    else encuadrarVisible(app, p === 'planta' ? gP : gB, [0, 0.12, 1]);
  }
  poner('salar');
  Object.assign(app.ganchos, {
    cargada: (c = 1) => { st.carga = c; st.dir = 0; st.pausa = false; },
    corriendo: () => st.paso === 'bateria' && st.dir !== 0 && !st.pausa,
    completar: () => { if (st.dir) st.carga = st.dir > 0 ? 1 : 0; },
  });

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();
  let ultimaPantalla = -1;
  return {
    actualizar(dtReal) {
      const rotulo = andando() ? '❚❚ Pausa' : '▶ Reproducir';
      if (btnPlay.textContent !== rotulo) btnPlay.textContent = rotulo;
      // pausa congela la planta y la batería; la velocidad acelera o frena toda la animación
      const dt = st.pausa ? 0 : dtReal * st.vel;
      st.t += dt;
      const t = amb.t; // el balancín, el agua que corre, el velo de evaporación y la paleta en espera
      if (gS.visible) {
        if (st.play) { st.mes = Math.min(MESES, st.mes + dt * 1.2); if (st.mes >= MESES) st.play = false; const v = String(Math.round(st.mes * 10) / 10); if (deslizador.value !== v) deslizador.value = v; }
        const m = st.mes, etapa = Math.min(5, Math.floor(m / 3)), f = Math.min(1, (m - etapa * 3) / 3);
        const txMes = `Mes ${Math.floor(m)}`; if (etDes.textContent !== txMes) etDes.textContent = txMes; // tocar la página solo cuando cambia
        cambiarTexto(etMes, m >= MESES ? 'Mes 18: salmuera lista' : `Mes ${Math.floor(m)}`, OPT);
        const conc = etapa >= 5 ? CONC[5] : CONC[etapa] + (CONC[etapa + 1] - CONC[etapa]) * f;
        balancin.rotation.z = Math.sin(t * 2) * 0.25;
        let nFlujo = 0;
        piscinas.forEach((p, i) => {
          // nivel del agua: la piscina activa se llena, se evapora y luego pasa a la siguiente
          let nivel = 0;
          if (i === etapa) nivel = f < 0.12 ? suave(f / 0.12) : 1 - 0.6 * (f - 0.12) / 0.88;
          else if (i === etapa - 1 && f < 0.12) nivel = 0.4 * (1 - suave(f / 0.12));
          p.aguaM.visible = nivel > 0.01;
          p.aguaM.scale.y = Math.max(0.01, nivel * ALTO); p.aguaM.position.y = FONDO + 0.05 + p.aguaM.scale.y / 2 + p.sal.scale.y;
          colorConc(i === etapa ? conc : CONC[Math.min(i + 1, 5)], _c); p.aguaM.material.color.copy(_c);
          // costra de sal que queda en el fondo
          const costra = i < etapa ? 1 : i === etapa ? f : 0;
          const grosor = i < 2 ? 0.22 : 0.12;
          p.sal.scale.y = Math.max(0.001, costra * grosor); p.sal.position.y = FONDO + 0.05 + p.sal.scale.y / 2;
          p.cristales.children.forEach((c, j) => { c.visible = costra > j / 16; c.position.y = FONDO + 0.08 + p.sal.scale.y; });
          // salmuera que pasa por el canal hacia la piscina siguiente
          if (i === etapa && f < 0.12 && i > 0) {
            for (let k = 0; k < 14 && nFlujo < 40; k++) {
              const u = (k / 14 + t * 1.5) % 1;
              _m.compose(new THREE.Vector3(PX(i - 1) + PW / 2 - 0.2 + u * 1.3, 0.05 + Math.sin(u * Math.PI) * 0.15, 0.15 * Math.sin(k * 2.4)), _q, _s.setScalar(0.13));
              flujo.setMatrixAt(nFlujo++, _m);
            }
          }
        });
        if (etapa === 0 && f < 0.12) { // bombeo desde el pozo
          for (let k = 0; k < 14 && nFlujo < 40; k++) { const u = (k / 14 + t * 1.2) % 1; _m.compose(new THREE.Vector3(-12.8 + u * (PX(0) - PW / 2 + 12.5), 0.1, 0), _q, _s.setScalar(0.14)); flujo.setMatrixAt(nFlujo++, _m); }
        }
        flujo.count = nFlujo;
        // solo si las gotas se movieron: marcarlas en cada cuadro no dejaría descansar a la app
        const gotas = nFlujo ? `${etapa} ${t}` : '';
        if (gotas !== gotasAntes) { flujo.instanceMatrix.needsUpdate = true; gotasAntes = gotas; }
        if (nFlujo) flujo.material.color.copy(colorConc(conc, _c));
        // vapor sobre la piscina activa
        const act = piscinas[Math.min(etapa, 4)];
        vapor.forEach(s => {
          const u = s.userData, sube = (u.f + t * 0.35) % 1;
          s.position.set(act.x + u.x, 0.6 + sube * 3.4, u.z);
          s.scale.setScalar(0.6 + sube * 1.4); s.material.opacity = etapa < 5 && f > 0.12 ? 0.55 * Math.sin(sube * Math.PI) : 0;
        });
        etConc.visible = etapa < 5;
        if (etapa < 5) { cambiarTexto(etConc, `Litio: ${num(conc)} %`, { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); etConc.position.set(act.x, 3.9, 0); }
        etSal.visible = etapa >= 1; etSal.position.set(PX(0), 2.0, 0);
        // camión: en el mes 15 se carga y luego parte a la planta
        const fc = etapa >= 5 ? f : 0;
        camion.position.x = CAMION_X + suave(Math.max(0, fc - 0.45) / 0.55) * VIAJE;
        etCamion.visible = etapa >= 5;
        if (etapa >= 5) { cambiarTexto(etCamion, 'Salmuera con 6 % de litio → planta química', { ...OPT, color: '#1F7A3A' }); etCamion.position.copy(camion.position).add(new THREE.Vector3(0, 3.2, 0)); }
        nucleoSol.scale.setScalar(0.9 + Math.sin(t * 2) * 0.04);
      }
      if (gP.visible) {
        if (st.mezclando) st.mezcla = Math.min(1, st.mezcla + dt / 4);
        // mientras se mezcla, todo corre con el reloj de la escena; en espera, solo con el del ambiente
        const dq = st.pausa ? 0 : st.mezclando ? dt : amb.dt;
        paleta.rotation.y += dq * (st.mezclando ? 4 : 0.5);
        ionesP.forEach(p => {
          if (p.caido) return;
          if (dq) { p.v.x += (Math.random() - 0.5) * dq * 4; p.v.y += (Math.random() - 0.5) * dq * 4; p.v.z += (Math.random() - 0.5) * dq * 4; p.v.multiplyScalar(0.97); }
          const pos = p.o.position; pos.addScaledVector(p.v, dq);
          const separados = st.mezcla === 0;
          const minX = separados && (p.s === 'Na' || p.s === 'co3') ? 0.3 : -2.7, maxX = separados && (p.s === 'Li' || p.s === 'Cl') ? -0.3 : 2.7;
          pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX); pos.y = THREE.MathUtils.clamp(pos.y, -1.7, 1.7); pos.z = THREE.MathUtils.clamp(pos.z, -1.4, 1.4);
          if (st.mezcla > 0.25 && p.s === 'co3') {
            if (!p.par) { const libres = ionesP.filter(q => q.s === 'Li' && !q.tomado).slice(0, 2); if (libres.length === 2) { p.par = libres; libres.forEach(q => { q.tomado = true; }); } }
            if (p.par) {
              p.par.forEach((q, j) => { q.o.position.lerp(pos.clone().add(new THREE.Vector3(j ? 0.6 : -0.6, 0.1, 0)), Math.min(1, dt * 2)); });
              if (st.mezcla > 0.6) { p.v.set(0, -1.6, 0); if (pos.y <= -1.65) { p.caido = true; p.o.visible = false; p.par.forEach(q => { q.caido = true; q.o.visible = false; }); } }
            }
          }
        });
        const caidos = ionesP.filter(p => p.s === 'co3' && p.caido).length;
        precip.scale.y += ((caidos / 4) * 0.35 - precip.scale.y) * Math.min(1, dt * 2); precip.position.y = -1.99 + precip.scale.y / 2;
        if (caidos === 4 && st.mezclando) { st.mezclando = false; saco.visible = true; aviso('Se formó carbonato de litio (Li₂CO₃): el sólido blanco del fondo. Se filtra, se lava y se seca.', 'ok', 5000, { explica: true }); }
      }
      if (gB.visible) {
        if (st.dir) { st.carga = Math.min(1, Math.max(0, st.carga + st.dir * dt / 5)); if (st.carga === 1 || st.carga === 0) { if (st.dir > 0) aviso('Batería cargada: casi todos los iones de litio están en el grafito.', 'ok', undefined, { explica: true }); st.dir = 0; } }
        litios.forEach(l => {
          const k = suave(THREE.MathUtils.clamp((st.carga * 1.3 - l.d * 0.3), 0, 1));
          l.m.position.lerpVectors(l.c, l.a, k);
          l.m.position.y += Math.sin(k * Math.PI) * 0.6 * Math.sin(l.d * 20);
        });
        cargador.visible = st.dir > 0; cel.visible = st.dir <= 0; cel.position.set(0, 5.6, 0);
        cambiarTexto(etNivel, `Carga: ${Math.round(st.carga * 100)} %`, OPT);
        const clave = Math.round(st.carga * 100) * 3 + st.dir + 1;
        if (clave !== ultimaPantalla) { ultimaPantalla = clave; dibujarPantalla(); }
        elecB.count = st.dir ? 16 : 0;
        if (st.dir) { for (let i = 0; i < 16; i++) { let u = (i / 16 + st.t * 0.25) % 1; if (st.dir > 0) u = 1 - u; _m.compose(enCamino(u), _q, _s.setScalar(0.1)); elecB.setMatrixAt(i, _m); } elecB.instanceMatrix.needsUpdate = true; }
      }
    },
    salir() { amb.soltar(); des.forEach(x => x.dispose()); elecB.dispose(); flujo.dispose(); },
    caja() { return gS.visible ? new THREE.Box3(new THREE.Vector3(...CAJA_SALAR[0]), new THREE.Vector3(...CAJA_SALAR[1])) : cajaVisible(gP.visible ? gP : gB); },
  };
}
