// Los cuatro elementos de Empédocles y Aristóteles, comparados con lo que hoy sabemos de la materia.
import * as THREE from 'three';
import { h, seccion, boton, segmentado } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, vista, rnd } from '../comun.js';
import { suave, miniMolecula, bolita } from './util.js';

const R = 4.2; // distancia del centro a cada elemento
const POS = {
  fuego: new THREE.Vector3(0, R, 0), aire: new THREE.Vector3(-R, 0, 0),
  agua: new THREE.Vector3(0, -R, 0), tierra: new THREE.Vector3(R, 0, 0),
};
const ANTIGUO = {
  fuego: 'Fuego · caliente y seco', aire: 'Aire · caliente y húmedo',
  agua: 'Agua · fría y húmeda', tierra: 'Tierra · fría y seca',
};
const ACTUAL = {
  fuego: 'Fuego: una reacción química (combustión)', aire: 'Aire: mezcla de gases (N₂, O₂, Ar, CO₂…)',
  agua: 'Agua: compuesto de H y O (H₂O)', tierra: 'Tierra: mezcla de minerales (O, Si, Al, Fe, Ca…)',
};
const CUALIDADES = [['Caliente', 'fuego', 'aire'], ['Húmedo', 'aire', 'agua'], ['Frío', 'agua', 'tierra'], ['Seco', 'tierra', 'fuego']];
const OPT_ETQ = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 };

export function escenaCuatro(app, grupo) {
  const st = { vista: 'antigua', exp: null, k: 0, t: 0 };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };

  // cuadrado de Aristóteles
  const matLinea = matColor('#B5BFCE');
  const orden = ['fuego', 'aire', 'agua', 'tierra'];
  orden.forEach((a, i) => { const b = orden[(i + 1) % 4]; const c = new THREE.Mesh(GEO.cil, matLinea); ponerCilindro(c, POS[a], POS[b], 0.05); raiz.add(c); });
  const etqCual = CUALIDADES.map(([t, a, b]) => {
    const s = letrero(t, 0.62, { color: '#5B3FA0', borde: '#CDBFEA' });
    s.position.copy(POS[a]).add(POS[b]).multiplyScalar(0.5).multiplyScalar(1.12); raiz.add(s); return s;
  });

  // íconos antiguos
  const iconos = {};
  // fuego: llamas en forma de gota invertida, en capas
  const gF = new THREE.Group();
  const capaLlama = (c, esc, x, y, z) => {
    const m = mat({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0.7, transparent: true, opacity: 0.9, roughness: 0.6 });
    const g = new THREE.Group();
    const b = new THREE.Mesh(GEO.esfera, m); b.scale.setScalar(0.5); g.add(b);
    const p = new THREE.Mesh(GEO.cono, m); p.scale.set(0.47, 1.25, 0.47); p.position.y = 0.6; g.add(p);
    g.scale.setScalar(esc); g.position.set(x, y, z); gF.add(g); return g;
  };
  const llamas = [capaLlama('#E8401C', 1.25, 0, -0.35, 0), capaLlama('#FF8A1F', 0.95, 0, -0.42, 0.25), capaLlama('#FFD34D', 0.6, 0, -0.5, 0.5),
    capaLlama('#F2611D', 0.7, -0.7, -0.55, 0.1), capaLlama('#F2611D', 0.62, 0.68, -0.58, 0.1)];
  const BASE_Y = llamas.map(l => l.scale.y);
  const leños = mat({ color: '#6B4A2E', roughness: 0.9 });
  [-0.5, 0.5].forEach(s => { const l = new THREE.Mesh(GEO.cil, leños); l.scale.set(0.16, 1.9, 0.16); l.rotation.z = Math.PI / 2 + s * 0.5; l.position.set(0, -1.0, 0.3); gF.add(l); });
  iconos.fuego = gF;
  // aire: remolinos
  const gA = new THREE.Group();
  const matAire = mat({ color: '#9FC6E8', transparent: true, opacity: 0.75, roughness: 0.3 });
  [[0.9, 0.4], [0.6, -0.15], [0.75, -0.65]].forEach(([r, y], i) => {
    const geo = new THREE.TorusGeometry(r, 0.07, 8, 40, Math.PI * 1.5); des.push(geo);
    const m = new THREE.Mesh(geo, matAire); m.position.set(i === 1 ? 0.5 : -0.2, y, 0); m.rotation.z = i * 1.3; gA.add(m);
  });
  iconos.aire = gA;
  // agua: gota
  const gW = new THREE.Group();
  const matGota = mat({ color: '#2F86DE', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.9 });
  const bola = new THREE.Mesh(GEO.esfera, matGota); bola.scale.setScalar(0.95); bola.position.y = -0.3; gW.add(bola);
  const punta = new THREE.Mesh(GEO.cono, matGota); punta.scale.set(0.82, 1.25, 0.82); punta.position.y = 0.78; gW.add(punta);
  iconos.agua = gW;
  // tierra: rocas y pasto
  const gT = new THREE.Group();
  const geoRoca = new THREE.DodecahedronGeometry(1, 0); des.push(geoRoca);
  [['#8A6440', 0.95, 0, -0.2], ['#A27C55', 0.6, 0.85, -0.45], ['#6F5236', 0.55, -0.85, -0.5]].forEach(([c, s, x, y]) => { const m = new THREE.Mesh(geoRoca, mat({ color: c, roughness: 1, flatShading: true })); m.scale.setScalar(s); m.position.set(x, y, 0); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); gT.add(m); });
  const matPasto = mat({ color: '#4E9A3A', roughness: 0.8 });
  for (let i = 0; i < 7; i++) { const p = new THREE.Mesh(GEO.cono, matPasto); p.scale.set(0.08, 0.6, 0.08); p.position.set(-0.6 + i * 0.2, 0.7 + Math.random() * 0.1, 0.2); p.rotation.z = rnd(-0.3, 0.3); gT.add(p); }
  iconos.tierra = gT;
  orden.forEach(k => { iconos[k].position.copy(POS[k]); raiz.add(iconos[k]); });

  // vista actual: sustancias reales
  const modernos = {};
  const conjunto = (lista_) => { const g = new THREE.Group(); lista_.forEach(([obj, x, y, z = 0]) => { obj.position.set(x, y, z); obj.rotation.set(rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.4, 0.4)); g.add(obj); }); return g; };
  modernos.agua = conjunto([[miniMolecula('h2o', 0.5), -0.7, 0.3], [miniMolecula('h2o', 0.5), 0.7, 0.35], [miniMolecula('h2o', 0.5), 0, -0.5]]);
  modernos.aire = conjunto([[miniMolecula('n2', 0.45), -0.8, 0.7], [miniMolecula('n2', 0.45), 0.6, 0.75], [miniMolecula('n2', 0.45), -0.45, -0.15], [miniMolecula('n2', 0.45), 0.85, -0.45],
    [miniMolecula('o2', 0.45), 0.2, 0.2], [bolita('Ar', 0.24), -1.0, -0.75], [miniMolecula('co2', 0.4), 0.1, -1.0]]);
  const sio = new THREE.Group();
  [[0, 0, 0, 'Si', 0.4], [0.62, 0.3, 0, 'O', 0.3], [-0.62, 0.3, 0, 'O', 0.3], [0, -0.45, 0.45, 'O', 0.3], [0, -0.3, -0.55, 'O', 0.3]].forEach(([x, y, z, s, r]) => { const b = bolita(s, r); b.position.set(x, y, z); sio.add(b); });
  sio.scale.setScalar(0.75);
  modernos.tierra = conjunto([[miniMolecula('caco3', 0.45), -0.7, 0.3], [sio, 0.75, -0.2], [bolita('Fe', 0.24), -0.2, -0.85], [bolita('Al', 0.24), 0.5, 0.85]]);
  modernos.fuego = conjunto([[miniMolecula('ch4', 0.42), -0.95, 0.35], [miniMolecula('o2', 0.42), 0, 0.85], [miniMolecula('co2', 0.4), 0.9, -0.1], [miniMolecula('h2o', 0.42), 0, -0.7]]);
  orden.forEach(k => { modernos[k].position.copy(POS[k]); modernos[k].visible = false; raiz.add(modernos[k]); });

  const etq = {};
  orden.forEach(k => { const s = letrero(ANTIGUO[k], 0.6); raiz.add(s); etq[k] = s; });
  const ponerEtq = () => orden.forEach(k => {
    cambiarTexto(etq[k], st.vista === 'antigua' ? ANTIGUO[k] : ACTUAL[k], { ...OPT_ETQ, depthTest: false, orden: 20 });
    const off = k === 'fuego' ? new THREE.Vector3(0, 1.8, 0) : k === 'agua' ? new THREE.Vector3(0, -1.75, 0) : new THREE.Vector3(0, -1.65, 0);
    etq[k].position.copy(POS[k]).add(off);
  });

  // centro: escenario de los experimentos
  const centro = new THREE.Group(); raiz.add(centro);
  const titExp = letrero('', 0.62, { color: '#B4411A', borde: '#F1C7B4' }); titExp.position.set(0, 1.35, 0); titExp.visible = false; raiz.add(titExp);
  const parts = []; // partículas del experimento
  const matHumo = mat({ color: '#C9CED6', transparent: true, opacity: 0.7, roughness: 1 });
  const matChispa = mat({ color: '#FF8A1F', emissive: new THREE.Color('#FF8A1F'), emissiveIntensity: 0.8 });
  const matCeniza = mat({ color: '#6D6A66', roughness: 1 });
  const matGotita = mat({ color: '#2F86DE', roughness: 0.1, transparent: true, opacity: 0.9 });
  const matVapor = mat({ color: '#FFFFFF', transparent: true, opacity: 0.85, roughness: 1 });
  const matTronco = mat({ color: '#7A5532', roughness: 0.9 });
  function limpiarCentro() {
    while (centro.children.length) centro.remove(centro.children[0]);
    parts.length = 0; titExp.visible = false;
  }

  const res = h('div');
  const segVista = segmentado([['antigua', 'Mirada antigua'], ['actual', 'Mirada actual']], st.vista, (v) => ponerVista(v));
  app.panel.append(
    texto('Hace unos 2500 años, <b>Empédocles</b> propuso que todo estaba hecho de <b>fuego, aire, agua y tierra</b>, y <b>Aristóteles</b> les dio cualidades: caliente o frío, seco o húmedo. Si una cualidad cambiaba, un elemento se transformaba en otro.'),
    texto('Compare la mirada antigua con la actual usando los botones de abajo.', 'suave'),
    seccion('¿Cómo lo veían y cómo lo vemos?', segVista),
    seccion('Dos situaciones para comparar', h('div', { class: 'acciones' }, boton('Calentar el agua', () => experimento('agua'), 'primario'), boton('Quemar madera', () => experimento('madera'), 'primario')), res),
    seccion('Para conversar', lista([
      'En la mirada antigua, ¿qué cualidad cambia cuando el agua “se convierte” en aire?',
      '¿Por qué hoy decimos que el agua no es un elemento? (Pista: está formada por hidrógeno y oxígeno.)',
      'El fuego, ¿es una sustancia o algo que les pasa a las sustancias?',
    ])),
  );

  const EXPL = {
    antigua: {
      agua: ['El agua se transforma en aire', 'El agua es fría y húmeda. Al calentarla, cambia “frío” por “caliente” y, según Aristóteles, se convierte en <b>aire</b> (caliente y húmedo). Por eso el vapor parecía aire nuevo.'],
      madera: ['La madera libera sus cuatro elementos', 'Al quemarse, la madera suelta <b>fuego</b> (las llamas), <b>aire</b> (el humo), <b>agua</b> (la savia que hierve) y <b>tierra</b> (las cenizas). Para los griegos, era la prueba de que todo estaba hecho de esos cuatro elementos.'],
    },
    actual: {
      agua: ['Las moléculas siguen siendo H₂O', 'Al calentar el agua, sus moléculas se mueven más rápido y se separan: el líquido pasa a <b>vapor de agua</b>. No aparece una sustancia nueva: es un <b>cambio de estado</b>.'],
      madera: ['Combustión: se forman sustancias nuevas', 'La madera reacciona con el <b>oxígeno</b> del aire. Sus átomos se reorganizan y forman <b>dióxido de carbono (CO₂)</b> y <b>agua (H₂O)</b>, y se libera energía como luz y calor. Las cenizas son los minerales que tenía la madera. Es un <b>cambio químico</b>.'],
    },
  };
  function ponerRes() {
    res.innerHTML = '';
    if (!st.exp) { res.append(texto('Elija una situación para ver cómo la explicaban los griegos y cómo la explicamos hoy.', 'suave')); return; }
    const [t, d] = EXPL[st.vista][st.exp];
    res.append(h('div', { class: 'resultado' }, h('h4', {}, t), texto(d)));
  }

  function ponerVista(v) {
    st.vista = v; segVista.poner(v);
    orden.forEach(k => { iconos[k].visible = v === 'antigua'; modernos[k].visible = v === 'actual'; });
    etqCual.forEach(s => { s.visible = v === 'antigua'; });
    ponerEtq(); ponerRes();
    if (st.exp) experimento(st.exp);
  }

  function nueva(malla, desde, hasta, demora, dur, extra = {}) {
    malla.position.copy(desde); centro.add(malla);
    parts.push({ m: malla, desde: desde.clone(), hasta: hasta.clone(), demora, dur, ...extra });
  }

  function experimento(tipo) {
    limpiarCentro(); st.exp = tipo; st.k = 0;
    const [t] = EXPL[st.vista][tipo];
    cambiarTexto(titExp, t, { ...OPT_ETQ, color: '#B4411A', borde: '#F1C7B4', depthTest: false, orden: 20 }); titExp.visible = true;
    const o = new THREE.Vector3(0, -0.4, 0);
    if (tipo === 'agua') {
      // mechero simple bajo el agua
      const fl = new THREE.Mesh(GEO.cono, matChispa); fl.scale.set(0.3, 0.7, 0.3); fl.position.set(0, -1.75, 0); centro.add(fl);
      if (st.vista === 'antigua') {
        for (let i = 0; i < 9; i++) {
          const g = new THREE.Mesh(GEO.esfera, matGotita); g.scale.setScalar(0.24);
          const d = o.clone().add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(-0.6, 0), rnd(-0.3, 0.3)));
          nueva(g, d, POS.aire.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.6, 0.6), 0)), 0.4 + i * 0.28, 2.6, { tipo: 'vapor' });
        }
      } else {
        for (let i = 0; i < 9; i++) {
          const m = miniMolecula('h2o', 0.42);
          const d = o.clone().add(new THREE.Vector3((i % 3 - 1) * 0.55, Math.floor(i / 3) * -0.45, rnd(-0.2, 0.2)));
          const a = (i / 9) * Math.PI * 2;
          nueva(m, d, new THREE.Vector3(Math.cos(a) * 2.3, Math.sin(a) * 1.4 + 0.3, rnd(-1, 1)), 0.6 + i * 0.12, 2.4, { tipo: 'separa', gira: true });
        }
      }
    } else {
      const tronco = new THREE.Mesh(GEO.cil, matTronco); tronco.scale.set(0.32, 1.9, 0.32); tronco.rotation.z = Math.PI / 2; tronco.position.copy(o).add(new THREE.Vector3(0, -0.9, 0)); centro.add(tronco);
      parts.push({ m: tronco, tronco: true });
      if (st.vista === 'antigua') {
        const salidas = [['fuego', matChispa, 0.16], ['aire', matHumo, 0.3], ['agua', matGotita, 0.17], ['tierra', matCeniza, 0.17]];
        salidas.forEach(([dest, m, r], j) => {
          for (let i = 0; i < 6; i++) {
            const b = new THREE.Mesh(GEO.esferaB, m); b.scale.setScalar(r);
            nueva(b, o.clone().add(new THREE.Vector3(rnd(-0.7, 0.7), -0.7, rnd(-0.2, 0.2))), POS[dest].clone().add(new THREE.Vector3(rnd(-0.7, 0.7), rnd(-0.7, 0.7), 0.4)), 0.3 + i * 0.35 + j * 0.1, 2.2);
          }
        });
      } else {
        // entra oxígeno desde el aire, salen CO2 y H2O hacia arriba; quedan cenizas
        for (let i = 0; i < 4; i++) nueva(miniMolecula('o2', 0.5), POS.aire.clone().add(new THREE.Vector3(0.4, rnd(-0.6, 0.6), 0)), o.clone().add(new THREE.Vector3(rnd(-0.6, 0.6), -0.5, 0.3)), i * 0.3, 1.6, { tipo: 'entra', gira: true });
        for (let i = 0; i < 6; i++) {
          const clave = i % 2 ? 'h2o' : 'co2';
          nueva(miniMolecula(clave, 0.5), o.clone().add(new THREE.Vector3(rnd(-0.5, 0.5), -0.6, 0.2)), new THREE.Vector3(rnd(-2.2, 2.2), rnd(0.6, 1.8), rnd(-0.5, 0.8)), 2.0 + i * 0.25, 2.2, { tipo: 'sale', gira: true });
        }
        for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(GEO.esferaB, matCeniza); b.scale.setScalar(0.13); nueva(b, o.clone().add(new THREE.Vector3(rnd(-0.8, 0.8), -0.9, rnd(-0.2, 0.2))), o.clone().add(new THREE.Vector3(rnd(-0.9, 0.9), -1.25, rnd(-0.3, 0.3))), 2.5, 2, { tipo: 'ceniza' }); }
        const fl = new THREE.Group();
        [['#E8401C', 1, 0], ['#FF8A1F', 0.75, 0.2], ['#FFD34D', 0.48, 0.4]].forEach(([c, e, z]) => {
          const m = c === '#E8401C' ? matChispa : mat({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0.7, transparent: true, opacity: 0.9 });
          const b = new THREE.Mesh(GEO.esfera, m); b.scale.setScalar(0.5 * e); b.position.set(0, 0, z); fl.add(b);
          const p = new THREE.Mesh(GEO.cono, m); p.scale.set(0.47 * e, 1.25 * e, 0.47 * e); p.position.set(0, 0.6 * e, z); fl.add(p);
        });
        fl.scale.setScalar(0.9); fl.position.copy(o).add(new THREE.Vector3(0, -0.45, 0.2)); centro.add(fl); parts.push({ m: fl, llama: true });
        const ec = letrero('madera + oxígeno → CO₂ + H₂O + cenizas + energía', 0.52, { color: '#17202E' }); ec.position.set(0, -2.45, 0); centro.add(ec);
      }
    }
    ponerRes();
  }

  ponerVista('antigua');
  vista(app, new THREE.Vector3(0, -0.2, 0), 23.5, new THREE.Vector3(0, 0.08, 1));

  return {
    actualizar(dt, t) {
      st.t += dt; st.k += dt;
      llamas.forEach((l, i) => { l.scale.y = BASE_Y[i] * (1 + 0.1 * Math.sin(t * 9 + i * 2)); l.rotation.z = 0.06 * Math.sin(t * 5 + i); });
      iconos.aire.rotation.z = Math.sin(t * 0.8) * 0.15; iconos.aire.children.forEach((c, i) => { c.rotation.z += dt * (0.6 + i * 0.3); });
      orden.forEach((k, i) => { modernos[k].children.forEach((c, j) => { c.rotation.y += dt * 0.4; c.position.y += Math.sin(t * 1.5 + i + j) * 0.002; }); });
      parts.forEach(p => {
        if (p.tronco) { if (st.exp === 'madera') { const f = Math.max(0.25, 1 - st.k / 6); p.m.scale.set(0.32 * (0.6 + 0.4 * f), 1.9 * f, 0.32 * (0.6 + 0.4 * f)); p.m.material = f < 0.5 ? matCeniza : matTronco; } return; }
        if (p.llama) { const f = Math.max(0, 1 - Math.max(0, st.k - 5) / 1.5); p.m.scale.set(0.9 * f, 0.9 * f * (1 + 0.12 * Math.sin(t * 11)), 0.9 * f); p.m.visible = f > 0.02; return; }
        if (p.desde === undefined) return;
        const k = suave((st.k - p.demora) / p.dur);
        p.m.position.lerpVectors(p.desde, p.hasta, k);
        if (p.tipo !== 'entra' && p.tipo !== 'ceniza') p.m.position.y += Math.sin(k * Math.PI) * 0.6;
        if (p.gira) p.m.rotation.y += dt * 2;
        if (p.tipo === 'vapor') { p.m.material = k > 0.35 ? matVapor : matGotita; p.m.scale.setScalar(0.24 + k * 0.25); }
        if (p.tipo === 'entra') p.m.visible = k < 0.98;
        if (p.tipo === 'sale' || !p.tipo) p.m.visible = st.k >= p.demora;
      });
    },
    salir() { des.forEach(x => x.dispose()); },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
}
