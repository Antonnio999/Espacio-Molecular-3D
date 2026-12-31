// Litio: del salar de Atacama a la batería.
// 1) Piscinas de evaporación (se recorre con un deslizador de meses), 2) planta química, 3) batería de ion litio.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso, controlesPantalla, sepDock, menosMovimiento } from '../../ui.js';
import { GEO, matColor, matElemento, cambiarTexto, spriteTexto, estiloSimbolo, alFrente } from '../../graficos.js';
import { paletaDistinguible, colorDe } from '../../quimica.js';
import { LIVIANO } from '../../dispositivo.js';
import { enUna, copias, matAtomos } from './enjambre.js';
import { texto, lista, letrero, encuadrar, encuadrarVisible, cajaVisible, rnd } from '../comun.js';
import { suave, miniMolecula, vidrio, conFondo, agua, texturaSuave } from './util.js';
import { crearPaisaje } from '../../paisaje.js';
import { maquetaSalar, nivelSuelo, talud, PX, PW, PD, HONDO } from './salar.js';
import { aparatoPlanta, aparatoBateria, caminoCable, CARGADOR } from './litio_aparatos.js';
import { sonido } from '../../sonido.js';
import { crearRitmo } from '../../sonido_app.js';

const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };
const CONC = [0.2, 0.6, 1.5, 3.0, 4.5, 6.0]; // % de litio al comenzar cada etapa (y al final)
const COL_CONC = [[0.2, '#1FB9DC'], [1.0, '#12B3AE'], [2.5, '#1FA763'], [4.0, '#9FC22C'], [6.0, '#F5C518']]; // turquesa → verde esmeralda → amarillo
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

// Un solo símbolo por ion, con su carga, pegado a la cara de la esfera que se ve: crece con ella, otro ion que esté delante lo tapa y nunca se
// apaga ni se corre como un letrero. Con las señas de Accesibilidad no se escribe otro encima (conSimbolo)
const IONES = { Li: 'Li⁺', Na: 'Na⁺', Cl: 'Cl⁻', co3: 'CO₃²⁻' };
function simboloIon(s, r, en = new THREE.Object3D()) {
  const t = alFrente(spriteTexto(IONES[s], s === 'co3' ? 0.6 : 1.05, estiloSimbolo(colorDe(s === 'co3' ? 'C' : s))));
  t.userData.minPx = 20; en.scale.setScalar(r); en.add(t); return en;
}

export function escenaLitio(app, grupo) {
  const amb = app.ambiente; amb.usar();
  let gotasAntes = null;
  const st = { paso: 'salar', t: 0, mes: 0, play: false, mezcla: 0, mezclando: false, carga: 0.15, dir: 0, enchufado: false, enchufe: 0, pausa: false, vel: 1 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const K = crearPaisaje(app);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };

  /* ===================== 1. salar y piscinas ===================== */
  const gS = new THREE.Group(); raiz.add(gS);
  const { piscinas, ponerSal, balancin, camion, elSol, brisa, liberar } = maquetaSalar(app, K, gS); // cómo se ve (salar.js)
  piscinas.forEach((p, i) => { const et = letrero(`Piscina ${i + 1}`, 0.6); et.position.set(p.x, 0.1, PD / 2 + 1.0); gS.add(et); });
  const etPozo = letrero('Se bombea salmuera', 0.62); etPozo.position.set(-13.4, 3.8, 0); gS.add(etPozo);
  // camión que lleva la salmuera concentrada a la planta
  const CAMION_X = PX(4) - 1.9, VIAJE = 5; // termina dentro del cuadro, con su letrero
  camion.position.x = CAMION_X;
  const etCamion = letrero('', 0.62); gS.add(etCamion);
  // flujo de salmuera y vapor
  const geoGota = new THREE.SphereGeometry(1, 8, 6); des.push(geoGota);
  const flujo = new THREE.InstancedMesh(geoGota, mat({ color: COL_CONC[0][1], roughness: 0.2 }), 40); flujo.count = 0; gS.add(flujo);
  const vapor = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false })); des.push(s.material); s.raycast = () => {}; s.userData = { f: i / 6, x: ((i * 5) % 6 - 2.5) * 0.5, z: ((i * 2) % 5 - 2) * 0.45 }; gS.add(s); vapor.push(s); }
  const etMes = letrero('Mes 0', 1.05); etMes.position.set(PX(2), 6.1, -0.6); gS.add(etMes);
  const etConc = letrero('', 0.85, { color: '#1E5AA8', borde: '#9DB8E8' }); gS.add(etConc);
  const etSal = letrero('Queda sal común (NaCl)', 0.6); etSal.visible = false; gS.add(etSal);

  /* ===================== 2. planta química ===================== */
  const gP = new THREE.Group(); gP.visible = false; raiz.add(gP);
  const matVid = vidrio(); des.push(matVid);
  const matAgua = agua('#9FD2F0', 0.35); matAgua.vertexColors = true; des.push(matAgua);
  const { paleta, saco } = aparatoPlanta(K, gP); // cómo se ven (litio_aparatos.js)
  const reactor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5, 48, 1, true), matVid); des.push(reactor.geometry); reactor.position.set(0, 0.5, 0); gP.add(conFondo(reactor));
  // líquido: una sola pieza, con la superficie más clara y el borde que sube por el vidrio
  const formaLiq = new THREE.LatheGeometry([[0, -2], [3.15, -2], [3.15, 2.1], [3.1, 2.03], [2.95, 2], [0, 2]].map(([r, y]) => new THREE.Vector2(r, y)), 48); des.push(formaLiq);
  formaLiq.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: formaLiq.attributes.position.count }, (_, i) => (i % 6 > 2 ? 1.25 : 1)).flatMap((v) => [v, v, v]), 3));
  gP.add(new THREE.Mesh(formaLiq, matAgua));
  const precip = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 1, 48), mat({ color: '#FFFFFF', roughness: 0.9 })); des.push(precip.geometry); precip.position.y = -1.95; precip.scale.y = 0.001; gP.add(precip);
  const etA = letrero('Salmuera con LiCl', 0.5); etA.position.set(-6, 5.2, 0); gP.add(etA);
  const etB = letrero('Carbonato de sodio', 0.5); etB.position.set(6, 5.2, 0); gP.add(etB);
  const ionesP = [];
  const R_ION = { Li: 0.26, Cl: 0.4, Na: 0.3, co3: 0.5 }; // el del carbonato no es una esfera: hasta dónde llegan sus átomos
  const ion = (s, x, y) => {
    const o = new THREE.Group(); // lo que se ve va en una malla por sustancia; acá, su lugar y su símbolo
    o.add(simboloIon(s, R_ION[s]));
    o.position.set(x, y, rnd(-1, 1)); gP.add(o);
    const p = { o, s, v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)) }; ionesP.push(p); return p;
  };
  for (let i = 0; i < 8; i++) { ion('Li', rnd(-2.5, -0.3), rnd(-1.5, 1.5)); ion('Cl', rnd(-2.5, -0.3), rnd(-1.5, 1.5)); }
  for (let i = 0; i < 4; i++) ion('co3', rnd(0.3, 2.5), rnd(-1.5, 1.5));
  for (let i = 0; i < 8; i++) ion('Na', rnd(0.3, 2.5), rnd(-1.5, 1.5));
  const guardar = (x) => { des.push(x); return x; };
  const enjambres = ['Li', 'Cl', 'Na', 'co3'].map((s) => {
    const r = s === 'co3' ? 0 : R_ION[s], lista = ionesP.filter((p) => p.s === s).map((p) => p.o), geo = r ? new THREE.SphereGeometry(r, LIVIANO ? 16 : 26, LIVIANO ? 12 : 18) : enUna(miniMolecula('co3', 0.42));
    const cuerpo = copias(guardar, geo, r ? matElemento(s) : matAtomos(guardar), lista.length, gP);
    cuerpo.malla.userData.conSimbolo = true;
    return { seguir: () => cuerpo.seguir(lista) };
  });
  enjambres.forEach((e) => e.seguir());
  const eqP = letrero('2 LiCl + Na₂CO₃ → Li₂CO₃ (sólido) + 2 NaCl', 0.6); eqP.position.set(0, 6.0, 0); gP.add(eqP);
  const etSaco = letrero('Li₂CO₃: polvo blanco', 0.46); etSaco.position.y = 1.6; saco.add(etSaco);

  /* ===================== 3. batería y celular ===================== */
  const gB = new THREE.Group(); gB.visible = false; raiz.add(gB);
  const camino = caminoCable(3.3, 3.4, 4.6, 0.95);
  const { cel, cristal, cargador } = aparatoBateria(K, gB, camino); des.push(cristal); // cómo se ven (litio_aparatos.js)
  const carcasa = new THREE.Mesh(new THREE.BoxGeometry(9.88, 4.88, 2.4), mat({ color: '#CFE3F5', transparent: true, opacity: 0.22, depthWrite: false })); des.push(carcasa.geometry); gB.add(carcasa); // electrolito
  // átomos de oxígeno del óxido metálico
  const oxigenos = new THREE.InstancedMesh(GEO.esferaB, paletaDistinguible() ? matElemento('O') : matColor('#E5484D'), 30); gB.add(oxigenos);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) oxigenos.setMatrixAt(i * 5 + j, new THREE.Matrix4().makeScale(0.09, 0.09, 0.09).setPosition(2.5 + j * 0.4, -1.92 + i * 0.8, 0.9));
  const sep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.6, 2.3), mat({ color: '#FFFFFF', transparent: true, opacity: 0.6, depthWrite: false })); des.push(sep.geometry); gB.add(sep);
  const etSep = letrero('Separador', 0.38, { color: '#5B667A' }); etSep.position.set(0, -2.9, 1.3); gB.add(etSep);
  const etA2 = letrero('Grafito (−)', 0.5); etA2.position.set(-3.3, -3.1, 1.3); gB.add(etA2);
  const etC2 = letrero('Óxido metálico (+)', 0.5); etC2.position.set(3.3, -3.1, 1.3); gB.add(etC2);
  // la pantalla del celular muestra la carga
  const cvP = document.createElement('canvas'); cvP.width = 256; cvP.height = 480;
  const texP = new THREE.CanvasTexture(cvP); texP.colorSpace = THREE.SRGBColorSpace; des.push(texP);
  const pantalla = new THREE.Mesh(cristal, new THREE.MeshBasicMaterial({ map: texP })); des.push(pantalla.material); pantalla.position.z = 0.138; cel.add(pantalla);
  function dibujarPantalla() {
    const g = cvP.getContext('2d');
    const on = st.dir < 0 || st.carga > 0.02;
    g.fillStyle = st.dir < 0 ? '#2B6FE0' : '#0E1522'; g.fillRect(0, 0, 256, 480);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 10; g.strokeRect(70, 150, 116, 210); g.fillStyle = '#FFFFFF'; g.fillRect(105, 132, 46, 18);
    const c = st.carga, col = c > 0.5 ? '#4CC488' : c > 0.2 ? '#F2C94C' : '#FF6B73';
    g.fillStyle = col; const hgt = 190 * c; g.fillRect(80, 350 - hgt, 96, hgt);
    g.fillStyle = '#FFFFFF'; g.font = '900 54px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(app.interrogar && app.interrogar.tapa('numeros') ? '— %' : `${Math.round(c * 100)} %`, 128, 430);
    if (st.dir > 0) { g.font = '900 64px Nunito, sans-serif'; g.fillText('⚡', 128, 100); } else if (st.dir < 0) { g.font = '800 34px Nunito, sans-serif'; g.fillText('en uso', 128, 95); }
    texP.needsUpdate = true;
    return on;
  }
  const etCargador = letrero('Cargador', 0.4); etCargador.position.set(CARGADOR.x, CARGADOR.y + 0.62, 0.4); cargador.add(etCargador);
  const etNivel = letrero('Carga: 15 %', 0.6); etNivel.position.set(6.8, 1.5, 0); gB.add(etNivel);
  // entre lámina y lámina, cerca del borde de adelante: más atrás, la lámina de arriba los tapaba con su símbolo
  const litios = [], BORDE = 2.2; // hasta dónde llegan las láminas, desde el centro
  for (let i = 0; i < 15; i++) {
    const m = simboloIon('Li', 0.25); gB.add(m);
    const capa = i % 5, col = Math.floor(i / 5), z = 0.62 + 0.1 * ((capa + col) % 2);
    litios.push({ m, a: new THREE.Vector3(-4.0 + col * 0.7, -1.6 + capa * 0.8, z), c: new THREE.Vector3(2.6 + col * 0.7, -1.6 + capa * 0.8, z), d: i / 15 });
  }
  const iones3 = copias(guardar, new THREE.SphereGeometry(1, LIVIANO ? 16 : 26, LIVIANO ? 12 : 18), matElemento('Li'), litios.length, gB);
  iones3.malla.userData.conSimbolo = true;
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
  const ritmo = crearRitmo(); let etapaOida = null;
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
  const ctrlBat = h('span', { style: { display: 'contents' } }, boton('⚡ Cargar', () => { st.dir = 1; st.pausa = false; }), boton('Usar el celular', () => { st.pausa = false; if (st.carga <= 0.01) aviso('La batería está descargada: cárguela primero.', 'info'); else st.dir = -1; }), boton('Detener', () => { st.dir = 0; st.enchufado = false; }));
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
  app.ganchos.tapar = () => { dibujarPantalla(); };
  Object.assign(app.ganchos, {
    cargada: (c = 1) => { st.carga = c; st.dir = 0; st.pausa = false; },
    corriendo: () => st.paso === 'bateria' && st.dir !== 0 && !st.pausa,
    completar: () => { if (st.dir) st.carga = st.dir > 0 ? 1 : 0; },
  });

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const _v = new THREE.Vector3(), costras = [0, 0, 0, 0, 0], GROSOR = (i) => (i < 2 ? 0.22 : 0.12);
  let ultimaPantalla = -1, bombeo = 0;
  return {
    actualizar(dtReal) {
      const rotulo = andando() ? '❚❚ Pausa' : '▶ Reproducir';
      if (btnPlay.textContent !== rotulo) btnPlay.textContent = rotulo;
      // pausa congela la planta y la batería; la velocidad acelera o frena toda la animación
      const dt = st.pausa ? 0 : dtReal * st.vel;
      st.t += dt;
      if (andando()) {
        if (st.paso === 'salar') sonido.mantener('viento', 0.4);
        else if (st.paso === 'planta') sonido.mantener('agua', 0.35, 0.3);
        else if (ritmo(dt, 0.9)) sonido.tocar('foton:electron', { nivel: 0.7 });
      }
      const t = amb.t; // el balancín, el agua que corre, el velo de evaporación y la paleta en espera
      if (gS.visible) {
        if (st.play) { st.mes = Math.min(MESES, st.mes + dt * 1.2); if (st.mes >= MESES) st.play = false; const v = String(Math.round(st.mes * 10) / 10); if (deslizador.value !== v) deslizador.value = v; }
        const m = st.mes, etapa = Math.min(5, Math.floor(m / 3)), f = Math.min(1, (m - etapa * 3) / 3);
        const txMes = `Mes ${Math.floor(m)}`; if (etDes.textContent !== txMes) etDes.textContent = txMes; // tocar la página solo cuando cambia
        cambiarTexto(etMes, m >= MESES ? 'Mes 18: salmuera lista' : `Mes ${Math.floor(m)}`, OPT);
        if (etapa !== etapaOida) { if (st.play && etapaOida !== null) sonido.tocar('cristal'); etapaOida = etapa; } // en cada piscina queda sal
        const conc = etapa >= 5 ? CONC[5] : CONC[etapa] + (CONC[etapa + 1] - CONC[etapa]) * f;
        if (st.play) bombeo += amb.dt; // el pozo trabaja solo mientras corren los meses
        balancin.rotation.z = Math.sin(bombeo * 2) * 0.2;
        let nFlujo = 0;
        piscinas.forEach((p, i) => {
          // nivel del agua: la piscina activa se llena, se evapora y luego pasa a la siguiente
          let nivel = 0;
          if (i === etapa) nivel = f < 0.12 ? suave(f / 0.12) : 1 - 0.6 * (f - 0.12) / 0.88;
          else if (i === etapa - 1 && f < 0.12) nivel = 0.4 * (1 - suave(f / 0.12));
          // costra de sal que queda en el fondo
          costras[i] = i < etapa ? 1 : i === etapa ? f : 0;
          p.agua.visible = nivel > 0.01;
          if (p.agua.visible) {
            const y = Math.min(-0.03, -HONDO + costras[i] * GROSOR(i) + nivel * 0.68), meter = 2 * talud(y); // bajo el borde
            p.agua.position.set(p.x, nivelSuelo(i) + y, 0); p.agua.scale.set((PW + meter) / PW, 1, (PD + meter) / PD);
            p.agua.material.color.copy(colorConc(i === etapa ? conc : CONC[Math.min(i + 1, 5)], _c));
          }
          // salmuera que pasa por el canal hacia la piscina siguiente
          if (i === etapa && f < 0.12 && i > 0) {
            for (let k = 0; k < 14 && nFlujo < 40; k++) {
              const u = (k / 14 + t * 1.5) % 1;
              _m.compose(_v.set(PX(i - 1) + PW / 2 - 0.35 + u * 1.75, nivelSuelo(i - 1) + 0.09 - u * 0.12 - Math.max(0, u - 0.85) * 1.4, 0.13 * Math.sin(k * 2.4)), _q, _s.setScalar(0.12));
              flujo.setMatrixAt(nFlujo++, _m);
            }
          }
        });
        if (etapa === 0 && f < 0.12) { // bombeo desde el pozo
          for (let k = 0; k < 14 && nFlujo < 40; k++) { const u = (k / 14 + t * 1.2) % 1; _m.compose(_v.set(PX(0) - PW / 2 + 0.12 + u * 0.4 + 0.05 * Math.sin(k * 3), nivelSuelo(0) + 0.14 - u * u * 0.75, 0.06 * Math.cos(k * 5)), _q, _s.setScalar(0.1)); flujo.setMatrixAt(nFlujo++, _m); }
        }
        ponerSal(costras, GROSOR);
        flujo.count = nFlujo;
        // solo si las gotas se movieron: marcarlas en cada cuadro no dejaría descansar a la app
        const gotas = nFlujo ? `${etapa} ${t}` : '';
        if (gotas !== gotasAntes) { flujo.instanceMatrix.needsUpdate = true; gotasAntes = gotas; }
        if (nFlujo) flujo.material.color.copy(colorConc(conc, _c));
        // velo de evaporación sobre la piscina activa: agua sola, a temperatura ambiente (casi no se ve)
        const act = piscinas[Math.min(etapa, 4)];
        vapor.forEach(s => {
          const u = s.userData, sube = (u.f + t * 0.35) % 1;
          s.position.set(act.x + u.x, 0.4 + sube * 2.4, u.z);
          s.scale.setScalar(1 + sube * 1.5); s.material.opacity = etapa < 5 && f > 0.12 ? 0.22 * Math.sin(sube * Math.PI) : 0; s.visible = s.material.opacity > 0.005;
        });
        etConc.visible = etapa < 5;
        if (etapa < 5) { cambiarTexto(etConc, `Litio: ${num(conc)} %`, { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); etConc.position.set(act.x, 3, 0); }
        etSal.visible = etapa >= 1; etSal.position.set(PX(0), 1, -2.4);
        // camión: en el mes 15 se carga y luego parte a la planta
        const fc = etapa >= 5 ? f : 0;
        camion.position.x = CAMION_X + suave(Math.max(0, fc - 0.45) / 0.55) * VIAJE;
        etCamion.visible = etapa >= 5;
        if (etapa >= 5) { cambiarTexto(etCamion, 'Salmuera con 6 % de litio → planta química', { ...OPT, color: '#1F7A3A' }); etCamion.position.copy(camion.position).add(new THREE.Vector3(0, 3.2, 0)); }
        elSol.quaternion.copy(app.camera.quaternion); // siempre de frente
        brisa(t);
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
        enjambres.forEach((e) => e.seguir());
        const caidos = ionesP.filter(p => p.s === 'co3' && p.caido).length;
        precip.scale.y += ((caidos / 4) * 0.35 - precip.scale.y) * Math.min(1, dt * 2); precip.position.y = -1.99 + precip.scale.y / 2;
        if (caidos === 4 && st.mezclando) { st.mezclando = false; sonido.tocar('cristal'); saco.visible = true; aviso('Se formó carbonato de litio (Li₂CO₃): el sólido blanco del fondo. Se filtra, se lava y se seca.', 'ok', 5000, { explica: true }); }
      }
      if (gB.visible) {
        if (st.dir) { st.carga = Math.min(1, Math.max(0, st.carga + st.dir * dt / 5)); if (st.carga === 1 || st.carga === 0) { if (st.dir > 0) aviso('Batería cargada: casi todos los iones de litio están en el grafito.', 'ok', undefined, { explica: true }); st.dir = 0; } }
        litios.forEach(l => {
          const k = suave(THREE.MathUtils.clamp((st.carga * 1.3 - l.d * 0.3), 0, 1));
          l.m.position.lerpVectors(l.c, l.a, k);
          // suben o bajan solo en el líquido: entre las láminas van derecho, sin atravesarlas
          const x = l.m.position.x / BORDE; if (Math.abs(x) < 1) l.m.position.y += Math.cos(x * Math.PI / 2) * 0.6 * Math.sin(l.d * 20);
        });
        iones3.seguir(litios.map((l) => l.m));
        // el celular no se va nunca: es su batería la que se carga. El cargador se le enchufa por abajo y sigue puesto al llegar a 100 %, hasta que se usa
        if (st.dir) st.enchufado = st.dir > 0;
        st.enchufe = menosMovimiento() ? +st.enchufado : THREE.MathUtils.clamp(st.enchufe + (st.enchufado ? dtReal : -dtReal) / 0.3, 0, 1);
        cargador.visible = st.enchufe > 0; if (cargador.visible) cargador.scale.setScalar(Math.max(0.01, suave(st.enchufe)));
        cambiarTexto(etNivel, `Carga: ${Math.round(st.carga * 100)} %`, OPT);
        const clave = Math.round(st.carga * 100) * 3 + st.dir + 1;
        if (clave !== ultimaPantalla) { ultimaPantalla = clave; dibujarPantalla(); }
        elecB.count = st.dir ? 16 : 0;
        if (st.dir) { for (let i = 0; i < 16; i++) { let u = (i / 16 + st.t * 0.25) % 1; if (st.dir > 0) u = 1 - u; _m.compose(enCamino(u), _q, _s.setScalar(0.1)); elecB.setMatrixAt(i, _m); } elecB.instanceMatrix.needsUpdate = true; }
      }
    },
    salir() { amb.soltar(); liberar(); oxigenos.dispose(); K.dispose(); des.forEach(x => x.dispose()); elecB.dispose(); flujo.dispose(); },
    caja() { return gS.visible ? new THREE.Box3(new THREE.Vector3(...CAJA_SALAR[0]), new THREE.Vector3(...CAJA_SALAR[1])) : cajaVisible(gP.visible ? gP : gB); },
  };
}
