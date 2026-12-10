// Tema 2 · Los modelos atómicos, con sus experimentos
import * as THREE from 'three';
import { h, aviso, seccion, segmentado, interruptor, boton, num, pestanasPlegables } from '../ui.js';
import { EL, porZ, configuracion, porNivel } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, cambiarTexto, ponerCilindro } from '../graficos.js';
import { reiniciarUI, liberarGrupo, propia, texto, lista, rnd, vista, letrero, capasElectrones, COLOR_CAPA, reenviarEscena } from './comun.js';
import { escenaCuatro } from './escenas/cuatro.js';

// escenas nuevas que se manejan solas (actualizar, salir)
const ESCENAS = { cuatro: escenaCuatro };

const LINEA = [
  ['cuatro', 'Los cuatro elementos', 'Empédocles · Aristóteles'], ['democrito', 'Demócrito y Leucipo', 's. V a. C.'], ['dalton', 'Dalton', '1808'], ['thomson', 'Thomson', '1897'],
  ['rutherford', 'Rutherford', '1911'], ['bohr', 'Bohr', '1913'], ['cuantico', 'Mecanocuántico', '1926'],
];

let grupo = null, sub = null, est = {};
const col = { proton: '#E5484D', neutron: '#9AA3B2', electron: '#2B6FE0', oro: '#E0B23A' };
const etq = (t, alto = 0.5, extra = {}) => spriteTexto(t, alto, { color: '#17202E', fondo: 'rgba(255,255,255,0.94)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, ...extra });

// Núcleo como racimo de esferas
function nucleo(Z, N, r = 0.22) {
  const g = new THREE.Group();
  const tot = Z + N;
  const R = r * Math.cbrt(tot) * 1.05;
  const pts = [];
  for (let i = 0; i < tot; i++) {
    const k = (i + 0.5) / tot, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const rr = R * Math.cbrt(k);
    pts.push(new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)).multiplyScalar(rr));
  }
  const orden = pts.map((p, i) => i).sort(() => Math.random() - 0.5);
  orden.forEach((idx, j) => {
    const m = new THREE.Mesh(GEO.esfera, matColor(j < Z ? col.proton : col.neutron));
    m.scale.setScalar(r); m.position.copy(pts[idx]);
    g.add(m);
  });
  return g;
}

function electron(r = 0.14) {
  const m = new THREE.Mesh(GEO.esfera, matColor(col.electron, { emissive: new THREE.Color('#1A3FA0'), emissiveIntensity: 0.3 }));
  m.scale.setScalar(r);
  return m;
}

/* ---------- Demócrito ---------- */
function democrito(app) {
  const max = 512;
  const cubos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#C9A27A', roughness: 0.7 }), max);
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 20, 14), new THREE.MeshStandardMaterial({ color: '#8C7A64', roughness: 0.45 }), max);
  cubos.userData.propio = esferas.userData.propio = true;
  grupo.add(cubos, esferas);
  est = { nivel: 0, t: 1, cubos, esferas, ini: [], fin: [] };
  const titulo = etq('¿Se puede dividir la materia para siempre?', 0.6);
  titulo.position.set(0, 4.8, 0); grupo.add(titulo);
  ponerNivel(0, true);
  app.panel.append(
    texto('En el siglo V a. C., los filósofos griegos <b>Leucipo</b> y su discípulo <b>Demócrito</b> se preguntaron qué pasaría si se divide un trozo de materia una y otra vez.'),
    texto('Pensaron que se llegaría a partículas que ya no se pueden dividir. Las llamaron <b>átomos</b>, que en griego significa “sin división”.'),
    seccion('Pruébelo', h('div', { class: 'acciones' }, boton('Dividir', () => ponerNivel(Math.min(4, est.nivel + 1))), boton('Volver a empezar', () => ponerNivel(0)))),
    texto('Era una idea filosófica, sin experimentos. Aristóteles la rechazó y defendió que todo estaba hecho de cuatro elementos (tierra, agua, aire y fuego). Su opinión se impuso durante casi 2000 años.', 'suave'),
  );
}
function ponerNivel(n, inmediato) {
  const { cubos, esferas } = est;
  const div = Math.min(n, 3);
  const k = 2 ** div, lado = 4 / k, sep = 1 + 0.35 * div;
  const pos = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) {
    pos.push(new THREE.Vector3((i - (k - 1) / 2) * lado * sep, (j - (k - 1) / 2) * lado * sep, (l - (k - 1) / 2) * lado * sep));
  }
  est.ini = est.fin.length ? est.fin.map(p => p.clone()) : pos.map(() => new THREE.Vector3());
  while (est.ini.length < pos.length) est.ini.push(est.ini[Math.floor(est.ini.length / 8)] ? est.ini[Math.floor(est.ini.length / 8)].clone() : new THREE.Vector3());
  est.fin = pos; est.lado = lado; est.nivel = n; est.t = inmediato ? 1 : 0;
  est.esAtomo = n >= 4;
  cubos.count = est.esAtomo ? 0 : pos.length;
  esferas.count = est.esAtomo ? pos.length : 0;
  if (n === 4) aviso('Llegamos a partículas que ya no se pueden dividir: los átomos, según Demócrito.', 'ok');
  else if (n > 0) aviso(`Ahora hay ${pos.length} trozos. Cada uno sigue siendo la misma materia.`, 'info', 2400);
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function actDemocrito(dt) {
  if (!est.fin) return;
  est.t = Math.min(1, est.t + dt * 1.6);
  const s = est.t * est.t * (3 - 2 * est.t);
  const malla = est.esAtomo ? est.esferas : est.cubos;
  const tam = est.esAtomo ? est.lado * 0.95 : est.lado * 0.96;
  est.fin.forEach((p, i) => {
    _p.copy(est.ini[i] || p).lerp(p, s);
    _s.setScalar(tam);
    _m4.compose(_p, _q, _s);
    malla.setMatrixAt(i, _m4);
  });
  malla.instanceMatrix.needsUpdate = true;
  grupo.rotation.y += dt * 0.12;
}

/* ---------- Dalton ---------- */
function dalton(app) {
  const els = [['H', 1, 0.55], ['C', 12, 0.85], ['N', 14, 0.9], ['O', 16, 0.95]];
  els.forEach(([s, m, r], i) => {
    const x = (i - 1.5) * 3;
    const e = new THREE.Mesh(GEO.esfera, matElemento(s)); e.scale.setScalar(r); e.position.set(x, 2.8, 0);
    const t = etq(`${EL[s].n} · masa ${m}`, 0.42); t.position.set(x, 2.8 + r + 0.6, 0);
    grupo.add(e, t);
  });
  const comp = [
    ['Monóxido de carbono (1 C : 1 O)', [['C', 0.85, -0.8], ['O', 0.95, 0.85]], -6],
    ['Dióxido de carbono (1 C : 2 O)', [['O', 0.95, -1.75], ['C', 0.85, 0], ['O', 0.95, 1.75]], 0],
    ['Agua según Dalton: HO', [['H', 0.55, -0.7], ['O', 0.95, 0.75]], 6],
  ];
  comp.forEach(([n, at, x0]) => {
    const g = new THREE.Group();
    at.forEach(([s, r, x]) => { const e = new THREE.Mesh(GEO.esfera, matElemento(s)); e.scale.setScalar(r); e.position.x = x; g.add(e); });
    g.position.set(x0, -1.6, 0); grupo.add(g);
    g.userData.gira = true;
    const t = etq(n, 0.4); t.position.set(x0, -3.2, 0); grupo.add(t);
  });
  app.panel.append(
    texto('En 1808 el químico inglés <b>John Dalton</b> propuso la primera teoría atómica basada en experimentos con gases y en las masas de las sustancias que reaccionan.'),
    seccion('Sus postulados', lista([
      'La materia está formada por átomos indivisibles, como esferas macizas.',
      'Los átomos de un mismo elemento son iguales entre sí en masa y propiedades.',
      'Los átomos de elementos distintos tienen masas distintas.',
      'Los compuestos se forman al unirse átomos en proporciones de números enteros sencillos (1:1, 1:2…).',
      'En una reacción química los átomos no se crean ni se destruyen: solo se reordenan.',
    ])),
    texto('Dalton creía que el agua era HO. Hoy sabemos que es H₂O, y que el átomo sí se puede dividir en partículas más pequeñas.', 'suave'),
  );
}

/* ---------- Thomson ---------- */
function thomson(app, vistaT = 'experimento') {
  est = { vista: vistaT, placas: false, haz: [] };
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  if (vistaT === 'experimento') {
    const tubo = propia(new THREE.CylinderGeometry(1.7, 1.7, 15, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#BFD7EA', transparent: true, opacity: 0.16, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    tubo.rotation.z = Math.PI / 2; g.add(tubo);
    const catodo = new THREE.Mesh(GEO.cil, matColor('#3A3F4A')); catodo.scale.set(1.1, 0.25, 1.1); catodo.rotation.z = Math.PI / 2; catodo.position.x = -7.2; g.add(catodo);
    const anodo = propia(new THREE.TorusGeometry(0.9, 0.12, 12, 40), matColor('#C8803C')); anodo.rotation.y = Math.PI / 2; anodo.position.x = -4.8; g.add(anodo);
    const pantalla = propia(new THREE.CircleGeometry(1.65, 48), new THREE.MeshStandardMaterial({ color: '#D9F7D0', emissive: '#7BE07B', emissiveIntensity: 0.25, side: THREE.DoubleSide }));
    pantalla.rotation.y = -Math.PI / 2; pantalla.position.x = 7.4; g.add(pantalla);
    const pmas = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 2), matColor('#E5484D')); pmas.position.set(0, 1.2, 0); pmas.userData.propio = true;
    const pmen = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 2), matColor('#2B6FE0')); pmen.position.set(0, -1.2, 0); pmen.userData.propio = true;
    g.add(pmas, pmen);
    est.plMas = pmas; est.plMen = pmen;
    [['Cátodo (−)', -7.2, -2.6], ['Ánodo (+)', -4.8, 2.6], ['Placa +', 0, 2.3], ['Placa −', 0, -2.3], ['Pantalla', 7.4, 2.6]].forEach(([t, x, y]) => { const s = etq(t, 0.42); s.position.set(x, y, 0); g.add(s); });
    est.punto = new THREE.Mesh(GEO.esfera, new THREE.MeshBasicMaterial({ color: '#4CE04C' }));
    est.punto.material.userData = {}; est.punto.scale.setScalar(0.22); est.punto.position.set(7.35, 0, 0); g.add(est.punto);
    const inst = new THREE.InstancedMesh(GEO.esferaB, matColor(col.electron, { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.8 }), 140);
    g.add(inst); est.inst = inst;
    for (let i = 0; i < 140; i++) est.haz.push({ x: -7 + (i / 140) * 14, y: rnd(-0.05, 0.05), z: rnd(-0.05, 0.05), vy: 0 });
    // rayos canales (Goldstein): partículas positivas que van hacia el cátodo y lo atraviesan por sus perforaciones
    const instC = new THREE.InstancedMesh(GEO.esferaB, matColor(col.proton, { emissive: new THREE.Color('#E5484D'), emissiveIntensity: 0.7 }), 70);
    instC.visible = false; g.add(instC); est.instC = instC; est.canal = [];
    for (let i = 0; i < 70; i++) est.canal.push({ x: rnd(-7.5, 4), y: rnd(-0.6, 0.6), z: rnd(-0.6, 0.6), vy: 0 });
    const brilloC = propia(new THREE.CircleGeometry(1.6, 40), new THREE.MeshStandardMaterial({ color: '#FFD0D0', emissive: '#FF5A5A', emissiveIntensity: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    brilloC.rotation.y = Math.PI / 2; brilloC.position.x = -7.48; brilloC.visible = false; g.add(brilloC); est.brilloC = brilloC;
    const etC = etq('← Rayos canales (+)', 0.42, { color: '#B4232C', borde: '#F2C1C4' }); etC.position.set(-4.3, -3.2, 0); etC.visible = false; g.add(etC); est.etC = etC;
    vista(app, new THREE.Vector3(0, 0, 0), 20, new THREE.Vector3(0.05, 0.3, 1));
  } else {
    const masa = propia(new THREE.SphereGeometry(3.2, 64, 48), new THREE.MeshStandardMaterial({ color: '#F28CA0', transparent: true, opacity: 0.38, roughness: 0.4, depthWrite: false }));
    g.add(masa);
    const n = 14;
    est.elec = [];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.4 + (i % 3) * 0.55;
      const p = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)).multiplyScalar(r);
      const e = electron(0.22); e.position.copy(p); e.userData.base = p.clone(); e.userData.f = rnd(0, 6);
      const m = spriteTexto('−', 0.42, { color: '#FFFFFF', tam: 80, contorno: 'rgba(20,40,90,0.7)' });
      e.add(m); m.position.set(0, 0, 0); m.scale.multiplyScalar(1 / 0.22);
      g.add(e); est.elec.push(e);
    }
    const t1 = etq('Esfera con carga positiva', 0.45); t1.position.set(0, 4.1, 0);
    const t2 = etq('Electrones (−) incrustados', 0.45); t2.position.set(0, -4.1, 0);
    g.add(t1, t2);
    vista(app, new THREE.Vector3(0, 0, 0), 15);
  }
}
function panelThomson(app) {
  const seg = segmentado([['experimento', 'Experimento'], ['modelo', 'Modelo']], est.vista, (v) => { liberarGrupo(app, est.g); thomson(app, v); panelThomsonExtra(); });
  const extra = h('div');
  const panelThomsonExtra = () => {
    extra.innerHTML = '';
    if (est.vista === 'experimento') extra.append(seccion('Tubo de rayos catódicos', interruptor('Encender placas con carga', est.placas, (v) => { est.placas = v; aviso(v ? 'El haz se curva hacia la placa positiva: sus partículas tienen carga negativa.' : 'Sin placas cargadas, el haz va derecho.', v ? 'ok' : 'info'); }),
      interruptor('Rayos canales de Goldstein', !!est.goldstein, (v) => { est.goldstein = v; est.instC.visible = v; est.brilloC.visible = v; est.etC.visible = v; aviso(v ? 'Partículas positivas viajan en sentido contrario y atraviesan el cátodo perforado.' : 'Rayos canales ocultos.', v ? 'ok' : 'info'); })),
      texto('Al aplicar un voltaje, del cátodo sale un haz que hace brillar la pantalla. Entre placas cargadas el haz se desvía hacia la placa <b>positiva</b>.'),
      texto('En 1886 <b>Eugen Goldstein</b> usó un cátodo con perforaciones y vio otros rayos que viajaban en sentido contrario: los <b>rayos canales</b> o anódicos, con carga <b>positiva</b>. La partícula positiva más liviana, la del hidrógeno, se llamó después <b>protón</b>.', 'suave'));
    else extra.append(texto('Thomson imaginó el átomo como una esfera de carga positiva con los electrones incrustados, como las pasas en un queque (por eso se le llama “modelo del budín de pasas”). En total, el átomo es neutro.'));
  };
  app.panel.append(
    texto('En 1897 <b>J. J. Thomson</b> estudió los rayos catódicos y demostró que están formados por partículas con carga negativa, mucho más livianas que un átomo: los <b>electrones</b>.'),
    seccion('Vista', seg), extra,
    texto('Fue la primera evidencia de que el átomo sí se puede dividir: tiene partes más pequeñas.', 'suave'),
  );
  panelThomsonExtra();
}
function actThomson(dt, t) {
  if (est.vista === 'experimento' && est.inst) {
    const vx = 9;
    est.haz.forEach((p, i) => {
      p.x += vx * dt;
      if (est.placas && p.x > -2 && p.x < 2) p.vy += 3.2 * dt;
      p.y += p.vy * dt;
      if (p.x > 7.3) { p.x = -7 + rnd(0, 0.3); p.y = rnd(-0.05, 0.05); p.vy = 0; }
      _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(0.07));
      est.inst.setMatrixAt(i, _m4);
    });
    est.inst.instanceMatrix.needsUpdate = true;
    if (est.goldstein) {
      est.canal.forEach((p, i) => {
        p.x -= 4 * dt;
        // entre las placas se desvían un poco hacia la placa negativa (son mucho más pesadas que los electrones)
        if (est.placas && p.x > -2 && p.x < 2) p.vy -= 0.5 * dt;
        p.y += p.vy * dt;
        // al llegar al cátodo, solo siguen las que pasan por las perforaciones (se concentran en el centro)
        if (p.x < -7.0) { p.y *= 0.9; p.z *= 0.9; }
        if (p.x < -7.45) { p.x = rnd(-4.5, 4); p.y = rnd(-0.6, 0.6); p.z = rnd(-0.6, 0.6); p.vy = 0; }
        _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(0.09));
        est.instC.setMatrixAt(i, _m4);
      });
      est.instC.instanceMatrix.needsUpdate = true;
    }
    const yObj = est.placas ? 1.05 : 0;
    est.punto.position.y += (yObj - est.punto.position.y) * Math.min(1, dt * 4);
  } else if (est.elec) {
    est.elec.forEach(e => { e.position.copy(e.userData.base).addScaledVector(new THREE.Vector3(Math.sin(t * 2 + e.userData.f), Math.cos(t * 1.7 + e.userData.f), 0), 0.06); });
  }
}

/* ---------- Rutherford ---------- */
function rutherford(app, vistaR = 'experimento') {
  est = { vista: vistaR, thomson: false, part: [], destellos: [], cuenta: { recto: 0, desv: 0, rebote: 0 }, acum: 0 };
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  if (vistaR === 'experimento') {
    const fuente = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), matColor('#6B7280')); fuente.position.x = -11; fuente.userData.propio = true; g.add(fuente);
    const lam = propia(new THREE.BoxGeometry(0.06, 5, 5), new THREE.MeshStandardMaterial({ color: col.oro, metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.55 }));
    g.add(lam);
    const det = propia(new THREE.CylinderGeometry(8, 8, 7, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#CFE8D2', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    g.add(det);
    const anillo = new THREE.Mesh(GEO.toro, matColor('#9CC9A3')); anillo.scale.setScalar(8); anillo.rotation.x = Math.PI / 2; anillo.position.y = -3.5; g.add(anillo);
    [['Fuente de partículas alfa (+)', -11, 2], ['Lámina de oro muy delgada', 0, 3.4], ['Pantalla detectora', 7, 4.2]].forEach(([t, x, y]) => { const s = etq(t, 0.45); s.position.set(x, y, 0); g.add(s); });
    const inst = new THREE.InstancedMesh(GEO.esferaB, matColor('#F07A2B', { emissive: new THREE.Color('#F07A2B'), emissiveIntensity: 0.6 }), 160);
    g.add(inst); est.inst = inst;
    for (let i = 0; i < 160; i++) est.part.push(nuevaAlfa(rnd(-10, 6)));
    vista(app, new THREE.Vector3(-1, 0, 0), 25, new THREE.Vector3(0.2, 0.55, 1));
  } else {
    const nuc = nucleo(4, 4, 0.12); g.add(nuc); est.nuc = nuc;
    est.elec = [];
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(GEO.toro, matColor('#9AA8C2')); orb.scale.setScalar(4.5); orb.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(orb);
      const e = electron(0.18); g.add(e); est.elec.push({ e, orb, f: i * 2.1 });
    }
    const t1 = etq('Núcleo: casi toda la masa y la carga positiva', 0.45); t1.position.set(0, 1.3, 0);
    const t2 = etq('Mucho espacio vacío', 0.45); t2.position.set(0, -5.4, 0);
    g.add(t1, t2);
    vista(app, new THREE.Vector3(0, 0, 0), 16);
  }
}
function nuevaAlfa(x) {
  const r = Math.sqrt(Math.random()) * 1.2, a = rnd(0, Math.PI * 2);
  return { p: new THREE.Vector3(x, r * Math.cos(a), r * Math.sin(a)), v: new THREE.Vector3(10, 0, 0), cruzo: x > 0 };
}
function panelRutherford(app) {
  const seg = segmentado([['experimento', 'Experimento'], ['modelo', 'Modelo']], est.vista, (v) => { liberarGrupo(app, est.g); rutherford(app, v); extraR(); });
  const extra = h('div');
  const cont = h('div', { class: 'contadores' });
  est.contEl = cont;
  const extraR = () => {
    est.contEl = cont;
    extra.innerHTML = '';
    if (est.vista === 'experimento') {
      extra.append(
        seccion('Resultados', cont),
        interruptor('Predicción con el modelo de Thomson', est.thomson, (v) => { est.thomson = v; est.cuenta = { recto: 0, desv: 0, rebote: 0 }; aviso(v ? 'Si la carga positiva estuviera repartida, ninguna partícula alfa debería desviarse mucho.' : 'Resultado real: casi todas pasan, algunas se desvían y unas pocas rebotan.', 'info', 4200); }),
        texto('En el experimento real solo 1 de cada 8000 partículas rebotaba. Aquí se exagera la cantidad para que se alcance a ver.', 'suave'),
      );
    } else extra.append(texto('Si el núcleo fuera una bolita de 1 cm en el centro de un estadio, los electrones estarían en las graderías más lejanas. Casi todo el átomo es espacio vacío.'));
  };
  app.panel.append(
    texto('En 1911 <b>Ernest Rutherford</b> y su equipo lanzaron partículas alfa (con carga positiva) contra una lámina de oro muy delgada.'),
    seccion('Vista', seg), extra,
    texto('Conclusión: el átomo tiene un <b>núcleo</b> muy pequeño, con casi toda la masa y la carga positiva. Los electrones se mueven alrededor, en un espacio casi vacío.'),
    texto('Faltaba una pieza: en 1932 <b>James Chadwick</b> descubrió que el núcleo también tiene partículas sin carga, los <b>neutrones</b>, con una masa parecida a la del protón.', 'suave'),
  );
  extraR();
}
function actRutherford(dt, t) {
  if (est.vista === 'experimento' && est.inst) {
    est.part.forEach((a, i) => {
      const antes = a.p.x;
      a.p.addScaledVector(a.v, dt);
      if (antes < 0 && a.p.x >= 0 && !a.cruzo) {
        a.cruzo = true;
        let th = 0;
        if (!est.thomson) {
          const u = Math.random();
          if (u < 0.02) th = rnd(95, 175); else if (u < 0.1) th = rnd(12, 70); else th = rnd(0, 2.5);
        } else th = rnd(0, 1.5);
        th = THREE.MathUtils.degToRad(th);
        const az = rnd(0, Math.PI * 2);
        a.v.set(Math.cos(th), Math.sin(th) * Math.cos(az), Math.sin(th) * Math.sin(az)).multiplyScalar(10);
        a.th = th;
      }
      const rr = Math.hypot(a.p.x, a.p.z);
      if ((a.cruzo && rr > 7.9) || Math.abs(a.p.y) > 3.5 || a.p.x < -12 || a.p.x > 12) {
        if (a.cruzo && rr > 7.9 && Math.abs(a.p.y) <= 3.5) {
          destello(a.p.clone());
          const deg = THREE.MathUtils.radToDeg(a.th || 0);
          if (deg < 10) est.cuenta.recto++; else if (deg < 90) est.cuenta.desv++; else est.cuenta.rebote++;
        }
        Object.assign(a, nuevaAlfa(-10));
        a.cruzo = false; a.th = 0;
      }
      _m4.compose(a.p, _q, _s.setScalar(0.09));
      est.inst.setMatrixAt(i, _m4);
    });
    est.inst.instanceMatrix.needsUpdate = true;
    for (let i = est.destellos.length - 1; i >= 0; i--) {
      const d = est.destellos[i]; d.t += dt;
      d.m.material.opacity = Math.max(0, 1 - d.t / 2.5);
      if (d.t > 2.5) { est.g.remove(d.m); d.m.material.dispose(); est.destellos.splice(i, 1); }
    }
    est.acum += dt;
    if (est.acum > 0.4 && est.contEl) {
      est.acum = 0;
      const c = est.cuenta;
      est.contEl.innerHTML = `<div><b>${c.recto}</b><span>pasan casi derecho</span></div><div><b>${c.desv}</b><span>se desvían</span></div><div><b>${c.rebote}</b><span>rebotan</span></div>`;
    }
  } else if (est.elec) {
    est.elec.forEach(({ e, orb, f }) => {
      const a = t * 1.3 + f;
      e.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0).applyEuler(orb.rotation);
    });
  }
}
function destello(p) {
  const m = new THREE.Mesh(GEO.esferaB, new THREE.MeshBasicMaterial({ color: '#5BE06A', transparent: true, opacity: 1 }));
  m.scale.setScalar(0.18); m.position.copy(p);
  est.g.add(m);
  est.destellos.push({ m, t: 0 });
}

/* ---------- Bohr ---------- */
const RYD = 1.0968e7;
function longitudOnda(ni, nf) { return 1e9 / (RYD * Math.abs(1 / (nf * nf) - 1 / (ni * ni))); }
function colorOnda(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else if (nm <= 780) { r = 1; }
  if (nm < 380 || nm > 780) return '#9AA3B2';
  return '#' + [r, g, b].map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join('');
}
function regionOnda(nm) { return nm < 380 ? 'ultravioleta (invisible)' : nm > 780 ? 'infrarrojo (invisible)' : 'luz visible'; }
function radioOrbita(n) { return 1.3 + n * 1.25; }

function bohr(app, z = 1) {
  est = { z, nivel: 1, fotones: [], salto: null };
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  const e = porZ(z);
  const N = Math.max(0, Math.round(e.m) - z);
  const nuc = nucleo(z, N, 0.2); g.add(nuc); est.nuc = nuc;
  const niveles = porNivel(configuracion(z));
  est.niveles = niveles;
  const maxN = z === 1 ? 5 : niveles.length;
  const dist = radioOrbita(maxN) * 3.1 + 5;
  est.elec = capasElectrones(g, niveles, radioOrbita, { total: maxN, rElectron: z === 1 ? 0.2 : 0.16, altoEtq: 0.021 * dist });
  if (z === 1) { est.elec[0].f = 0; est.elec[0].m.material = matColor(col.electron, { emissive: new THREE.Color('#1A3FA0'), emissiveIntensity: 0.3 }); }
  const t = letrero(`${e.n} (${e.s}) · Z = ${z} · electrones por capa: ${niveles.join(', ')}`, 0.026 * dist);
  t.position.set(0, radioOrbita(maxN) + 0.9 + 0.03 * dist, 0); g.add(t); est.titulo = t;
  vista(app, new THREE.Vector3(0, 0.7, 0), dist, new THREE.Vector3(0, 0.1, 1));
}
function panelBohr(app) {
  const irZ = (z) => { z = Math.min(20, Math.max(1, z)); liberarGrupo(app, est.g); bohr(app, z); sel.value = String(z); dib(); };
  const sel = h('select', { class: 'sel', id: 'bohrZ', onchange: (ev) => irZ(+ev.target.value) },
    ...Array.from({ length: 20 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === est.z ? true : null }, `${i + 1} · ${porZ(i + 1).n}`)));
  const pasos = h('div', { class: 'acciones' }, boton('◀ Anterior', () => irZ(est.z - 1)), boton('Siguiente ▶', () => irZ(est.z + 1)));
  const capasInfo = h('div', { class: 'leyenda' });
  const energias = h('div', { class: 'niveles' });
  const info = h('div', { class: 'nota' });
  const botones = h('div', { class: 'acciones' });
  const dib = () => {
    botones.innerHTML = ''; energias.innerHTML = ''; info.innerHTML = '';
    capasInfo.innerHTML = est.niveles.map((c, k) => `<div class="ley"><span class="punto" style="background:${COLOR_CAPA[k]}"></span>Capa ${k + 1}${k === est.niveles.length - 1 && est.niveles.length > 1 ? ' (de valencia)' : ''}<b>${c} ${c > 1 ? 'electrones' : 'electrón'}</b></div>`).join('');
    if (est.z !== 1) {
      info.innerHTML = 'Elija el hidrógeno (Z = 1) para ver cómo el electrón absorbe y emite energía al cambiar de nivel.';
      return;
    }
    for (let n = 1; n <= 5; n++) botones.append(boton(`Nivel ${n}`, () => saltar(n, dib), est.nivel === n ? 'activo' : ''));
    const svg = ['<svg viewBox="0 0 260 190" class="diag">'];
    for (let n = 1; n <= 5; n++) {
      const E = -13.6 / (n * n);
      const yy = [0, 176, 104, 66, 42, 20][n]; // separación no proporcional para que se lean las etiquetas
      svg.push(`<line x1="40" x2="200" y1="${yy}" y2="${yy}" stroke="${n === est.nivel ? '#1E6BFF' : '#9AA3B2'}" stroke-width="${n === est.nivel ? 3 : 1.5}"/><text x="4" y="${yy + 4}" font-size="11" fill="#586378">n=${n}</text><text x="206" y="${yy + 4}" font-size="10" fill="#586378">${num(E, 2)} eV</text>`);
      if (n === est.nivel) svg.push(`<circle cx="120" cy="${yy}" r="6" fill="#2B6FE0"/>`);
    }
    svg.push('</svg>');
    energias.innerHTML = svg.join('');
    if (est.ultimo) info.innerHTML = est.ultimo;
  };
  app.panel.append(
    texto('En 1913 <b>Niels Bohr</b> propuso que los electrones giran en órbitas fijas, llamadas <b>niveles de energía</b>. Mientras está en un nivel, el electrón no gana ni pierde energía.'),
    seccion('Elemento', sel, pasos, capasInfo),
    seccion('Energía del electrón', texto('Para subir de nivel el electrón <b>absorbe</b> un fotón; al bajar, <b>emite</b> uno. El color de la luz depende del salto.', 'suave'), botones, energias, info),
    texto('Las órbitas no están a escala: en el átomo real, cada nivel está mucho más lejos que el anterior. En el diagrama de energía, los niveles altos se dibujan más separados de lo real para poder leerlos.', 'suave'),
  );
  dib();
}
function saltar(n, redibujar) {
  if (est.z !== 1 || est.salto) return;
  const ni = est.nivel;
  if (n === ni) return;
  const e = est.elec[0];
  const nm = longitudOnda(ni, n);
  const c = colorOnda(nm);
  const sube = n > ni;
  const dE = Math.abs(13.6 / (ni * ni) - 13.6 / (n * n));
  est.ultimo = `${sube ? 'Absorbe' : 'Emite'} un fotón de <b>${Math.round(nm)} nm</b> (${regionOnda(nm)}), con ${num(dE, 2)} eV de energía.`;
  const foton = fotonMalla(c);
  est.g.add(foton);
  const dirFuera = e.m.position.clone().normalize();
  if (sube) {
    const desde = e.m.position.clone().addScaledVector(dirFuera, 9);
    est.fotones.push({ m: foton, desde, hasta: e.m.position.clone(), t: 0, dur: 0.9, fin: () => { est.salto = { n, t: 0 }; } });
  } else {
    est.salto = { n, t: 0, alTerminar: () => {
      const p = est.elec[0].m.position.clone();
      est.fotones.push({ m: foton, desde: p, hasta: p.clone().addScaledVector(p.clone().normalize(), 10), t: 0, dur: 1.1 });
    } };
    foton.visible = false;
  }
  est.nivel = n;
  aviso(est.ultimo, 'info', 4200);
  redibujar && setTimeout(redibujar, 50);
}
function fotonMalla(c) {
  const pts = [];
  for (let i = 0; i <= 60; i++) { const x = (i / 60) * 2.4 - 1.2; pts.push(new THREE.Vector3(x, Math.sin(i / 60 * Math.PI * 6) * 0.25, 0)); }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: c, linewidth: 2 }));
  l.userData.propio = true;
  const g = new THREE.Group();
  const brillo = new THREE.Mesh(GEO.esferaB, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75 }));
  brillo.scale.setScalar(0.22);
  g.add(l, brillo);
  return g;
}
function actBohr(dt, t) {
  for (const e of est.elec || []) {
    e.f += (e.w || 1.4 / Math.pow(e.n, 1.1)) * dt;
    if (est.salto && est.z === 1) {
      est.salto.t += dt;
      const k = Math.min(1, est.salto.t / 0.5);
      const r0 = e.r, r1 = radioOrbita(est.salto.n);
      const rr = r0 + (r1 - r0) * (k * k * (3 - 2 * k));
      e.m.position.set(Math.cos(e.f) * rr, Math.sin(e.f) * rr, 0);
      if (k >= 1) { e.r = r1; e.n = est.salto.n; const cb = est.salto.alTerminar; est.salto = null; cb && cb(); }
    } else e.m.position.set(Math.cos(e.f) * e.r, Math.sin(e.f) * e.r, 0);
  }
  for (let i = est.fotones.length - 1; i >= 0; i--) {
    const f = est.fotones[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.dur);
    f.m.visible = true;
    f.m.position.copy(f.desde).lerp(f.hasta, k);
    f.m.lookAt(f.hasta); f.m.rotateY(Math.PI / 2);
    if (k >= 1) { est.g.remove(f.m); est.fotones.splice(i, 1); f.fin && f.fin(); }
  }
  if (est.nuc) est.nuc.rotation.y += dt * 0.3;
}

/* ---------- Mecanocuántico ---------- */
function laguerre(k, a, x) {
  if (k === 0) return 1;
  let l0 = 1, l1 = 1 + a - x;
  for (let i = 1; i < k; i++) { const l2 = ((2 * i + 1 + a - x) * l1 - (i + a) * l0) / (i + 1); l0 = l1; l1 = l2; }
  return l1;
}
function radial(n, l, r) { const rho = 2 * r / n; return Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho); }
function angular(l, m, x, y, z, r) {
  if (r < 1e-9) return l === 0 ? 1 : 0;
  const X = x / r, Y = y / r, Z = z / r;
  if (l === 0) return 1;
  if (l === 1) return [Y, Z, X][m + 1];
  if (l === 2) return [X * Y, Y * Z, 3 * Z * Z - 1, X * Z, X * X - Y * Y][m + 2];
  return [Y * (3 * X * X - Y * Y), X * Y * Z, Y * (5 * Z * Z - 1), Z * (5 * Z * Z - 3), X * (5 * Z * Z - 1), Z * (X * X - Y * Y), X * (X * X - 3 * Y * Y)][m + 3];
}
const NOMBRE_M = { 1: { '-1': 'p_y', 0: 'p_z', 1: 'p_x' }, 2: { '-2': 'd_xy', '-1': 'd_yz', 0: 'd_z²', 1: 'd_xz', 2: 'd_x²−y²' } };
function nombreOrbital(n, l, m) {
  const letra = 'spdf'[l];
  if (l === 0) return `${n}s`;
  if (NOMBRE_M[l]) return `${n}${NOMBRE_M[l][m].replace('_', '')}`;
  return `${n}f (m = ${m})`;
}
function muestrear(n, l, m, N = 7000) {
  // distribución radial por tabla acumulada, dirección por rechazo
  const rmax = n * n * 2.6 + 6;
  const B = 1600, cdf = new Float64Array(B + 1);
  for (let i = 1; i <= B; i++) { const r = (i / B) * rmax; const R = radial(n, l, r); cdf[i] = cdf[i - 1] + r * r * R * R; }
  const tot = cdf[B];
  let r95 = rmax;
  for (let i = 1; i <= B; i++) if (cdf[i] / tot > 0.93) { r95 = (i / B) * rmax; break; }
  let amax = 0;
  for (let i = 0; i < 4000; i++) { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u); const v = angular(l, m, s * Math.cos(th), s * Math.sin(th), u, 1); amax = Math.max(amax, v * v); }
  amax *= 1.1;
  const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  const cA = new THREE.Color('#2B6FE0'), cB = new THREE.Color('#F07A2B');
  let k = 0, guard = 0;
  while (k < N && guard++ < 4e6) {
    const q = Math.random() * tot;
    let lo = 0, hi = B;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cdf[mid] < q) lo = mid; else hi = mid; }
    const r = ((lo + Math.random()) / B) * rmax;
    const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u);
    const x = s * Math.cos(th), y = s * Math.sin(th), z = u;
    const a = angular(l, m, x, y, z, 1);
    if (Math.random() * amax > a * a) continue;
    const fase = Math.sign(radial(n, l, r) * a) >= 0;
    pos.set([x * r, z * r, y * r], k * 3);
    const c = fase ? cA : cB;
    colr.set([c.r, c.g, c.b], k * 3);
    k++;
  }
  return { pos: pos.subarray(0, k * 3), col: colr.subarray(0, k * 3), r95 };
}
function cuantico(app) {
  est = { n: 2, l: 1, m: 0, nube: null };
  dibujarOrbital(app);
}
function dibujarOrbital(app) {
  if (est.g) liberarGrupo(app, est.g);
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  const { pos, col: cc, r95 } = muestrear(est.n, est.l, est.m);
  const esc = 5 / r95;
  const geo = new THREE.BufferGeometry();
  const p2 = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i++) p2[i] = pos[i] * esc;
  geo.setAttribute('position', new THREE.BufferAttribute(p2, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cc), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  pts.userData.propio = true;
  g.add(pts);
  const nuc = new THREE.Mesh(GEO.esfera, matColor(col.proton)); nuc.scale.setScalar(0.16); g.add(nuc);
  // ejes
  const ejes = [['x', new THREE.Vector3(1, 0, 0), '#C8323C'], ['y', new THREE.Vector3(0, 0, -1), '#2E8B57'], ['z', new THREE.Vector3(0, 1, 0), '#1E5AA8']];
  ejes.forEach(([n, v, c]) => {
    const pts2 = [v.clone().multiplyScalar(-6.5), v.clone().multiplyScalar(6.5)];
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.5 }));
    l.userData.propio = true; g.add(l);
    const s = spriteTexto(n, 0.42, { color: c, tam: 60, contorno: '#FFFFFF' }); s.position.copy(v.clone().multiplyScalar(7)); g.add(s);
  });
  const t = letrero(`Orbital ${nombreOrbital(est.n, est.l, est.m)} · n = ${est.n}, l = ${est.l}, m = ${est.m}`, 0.5);
  t.position.set(0, 6.2, 0); g.add(t); est.titulo = t;
}
function panelCuantico(app) {
  const zona = h('div');
  const ficha = h('div', { class: 'nota' });
  const dib = () => {
    zona.innerHTML = '';
    const segN = segmentado([1, 2, 3, 4].map(v => [v, String(v)]), est.n, (v) => { est.n = +v; if (est.l > est.n - 1) est.l = est.n - 1; if (Math.abs(est.m) > est.l) est.m = 0; dibujarOrbital(app); dib(); });
    const segL = segmentado(Array.from({ length: est.n }, (_, i) => [i, `${i} (${'spdf'[i]})`]), est.l, (v) => { est.l = +v; if (Math.abs(est.m) > est.l) est.m = 0; dibujarOrbital(app); dib(); });
    const segM = segmentado(Array.from({ length: 2 * est.l + 1 }, (_, i) => [i - est.l, String(i - est.l)]), est.m, (v) => { est.m = +v; dibujarOrbital(app); dib(); });
    zona.append(
      h('div', { class: 'qn' }, h('b', {}, 'n · nivel de energía'), segN),
      h('div', { class: 'qn' }, h('b', {}, 'l · tipo de orbital (forma)'), segL),
      h('div', { class: 'qn' }, h('b', {}, 'm · orientación'), segM),
    );
    ficha.innerHTML = `<b>Orbital ${nombreOrbital(est.n, est.l, est.m)}</b>. El nivel ${est.n} tiene ${est.n * est.n} orbitales y caben hasta ${2 * est.n * est.n} electrones. Cada orbital acepta 2 electrones con espín opuesto (s = +½ y s = −½).`;
  };
  app.panel.append(
    texto('Desde 1926, con los aportes de <b>Schrödinger</b>, <b>Heisenberg</b> y <b>De Broglie</b>, el electrón ya no se describe en una órbita. Se habla de <b>orbitales</b>: zonas donde es más probable encontrarlo.'),
    seccion('Números cuánticos', zona, ficha),
    texto('Cada punto es un lugar donde podría encontrarse el electrón. Donde hay más puntos, es más probable hallarlo. Los colores azul y naranjo indican las dos fases del orbital.', 'suave'),
  );
  dib();
}

/* ---------- control del modo ---------- */
function linea(app) {
  const cont = h('div', { class: 'linea', role: 'tablist', 'aria-label': 'Línea de tiempo' });
  LINEA.forEach(([id, n, a]) => cont.append(h('button', { class: 'hito', 'aria-selected': String(id === sub), onclick: () => app.irModo('modelos', id) }, h('small', {}, a), h('b', {}, n))));
  app.barra.append(cont);
  pestanasPlegables(app, cont);
  requestAnimationFrame(() => { const sel = cont.querySelector('[aria-selected="true"]'); if (sel) cont.scrollLeft = Math.max(0, sel.offsetLeft - (cont.clientWidth - sel.offsetWidth) / 2); });
}

function entrarSub(app, s) {
  sub = s;
  grupo = new THREE.Group(); app.scene.add(grupo);
  est = {};
  if (s === 'democrito') { democrito(app); vista(app, new THREE.Vector3(0, 0.6, 0), 17); }
  else if (s === 'dalton') { dalton(app); app.encuadrar(new THREE.Box3().setFromObject(grupo), new THREE.Vector3(0, 0.15, 1), 1.0); }
  else if (s === 'thomson') { thomson(app); panelThomson(app); }
  else if (s === 'rutherford') { rutherford(app); panelRutherford(app); }
  else if (s === 'bohr') { bohr(app, 1); panelBohr(app); }
  else if (s === 'cuantico') { cuantico(app); panelCuantico(app); vista(app, new THREE.Vector3(0, 0.9, 0), 22, new THREE.Vector3(0.6, 0.35, 1)); }
  else if (ESCENAS[s]) est.esc = ESCENAS[s](app, grupo);
  linea(app);
}

export const modelos = {
  ...reenviarEscena(() => est.esc),
  alTocar(app, ray, e) { if (est.esc && est.esc.alTocar) est.esc.alTocar(ray, e); },
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) { if (est.esc && est.esc.salir) est.esc.salir(); liberarGrupo(app, grupo); grupo = null; est = {}; },
  actualizar(app, dt, t) {
    if (!grupo) return;
    if (sub === 'democrito') actDemocrito(dt);
    else if (sub === 'dalton') grupo.children.forEach(c => { if (c.userData.gira) c.rotation.y += dt * 0.5; });
    else if (sub === 'thomson') actThomson(dt, t);
    else if (sub === 'rutherford') actRutherford(dt, t);
    else if (sub === 'bohr') actBohr(dt, t);
    else if (sub === 'cuantico' && est.g) est.g.rotation.y += dt * 0.08;
    else if (est.esc) est.esc.actualizar(dt, t);
  },
  caja() { return est.esc && est.esc.caja ? est.esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
};
